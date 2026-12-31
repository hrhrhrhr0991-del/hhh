/**
 * Rayan interpreter — tree-walking evaluator with closures, loops,
 * error handling and a bilingual standard library.
 */

import { Node, Program, Block } from './ast';
import { Parser } from './parser';
import { RayanError, formatError } from './errors';
import {
  Env, Value, RayDict, RayFunction, NativeFunction,
  BreakSignal, ContinueSignal, ReturnSignal, ThrowSignal, Pos,
  truthy, deepEqual, stringify, formatNumber, rtError, typeName, typeNameEn, escapeHtml,
} from './values';
import { makeBuiltins, checkArity, OutputFn, InputFn } from './builtins';

export interface RunOptions {
  print?: OutputFn;
  input?: InputFn | null;
  /** Exact-append channel used by template nodes (HtmlChunk / EchoHtml). */
  emit?: (text: string) => void;
}

export interface RunResult {
  /** Last expression value (REPL friendly). */
  value: Value;
  /** Whatever چاپ / print emitted. */
  output: string[];
  /** Populated when the program raised an error. */
  error?: RayanError;
  /** Pretty bilingual rendering with a source snippet. */
  prettyError?: string;
}

const MAX_CALL_DEPTH = 400;

export class Interpreter {
  readonly globals: Env;
  private callDepth = 0;
  private readonly print: OutputFn;
  private readonly input: InputFn | null;
  private readonly emitHtml: (text: string) => void;

  constructor(options: RunOptions = {}) {
    this.print = options.print ?? (() => {});
    this.input = options.input === undefined ? (() => '') : options.input;
    this.emitHtml = options.emit ?? (() => {});
    this.globals = new Env(null);
    for (const fn of makeBuiltins(this.print, this.input)) {
      this.globals.define(fn.fa, fn);
      this.globals.define(fn.en, fn);
    }
  }

  /** Runs a whole program; catches nothing — errors propagate as RayanError.
   *  A top-level `برگرد / return` ends the program with its value (REPL friendly). */
  runProgram(program: Program): Value {
    let last: Value = null;
    try {
      for (const stmt of program.body) {
        last = this.execNode(stmt, this.globals);
      }
    } catch (sig) {
      if (sig instanceof ReturnSignal) return sig.value;
      throw sig;
    }
    return last;
  }

  /** Convenience: parse + run, capturing output (used by tests and REPL). */
  static run(source: string, options: RunOptions = {}): RunResult {
    const output: string[] = [];
    const interp = new Interpreter({
      ...options,
      print: (t) => { output.push(t); options.print?.(t); },
    });
    try {
      const program = Parser.parse(source);
      const value = interp.runProgram(program);
      return { value, output };
    } catch (err) {
      if (err instanceof RayanError) {
        return {
          value: null,
          output,
          error: err,
          prettyError: formatError(source, err),
        };
      }
      throw err;
    }
  }

  // ------------------------------------------------------------------ exec

  private execNode(node: Node, env: Env): Value {
    switch (node.kind) {
      case 'Program':
        return this.runProgram(node);

      case 'Block':
        return this.execBlock(node.body, new Env(env));

      case 'FnDecl': {
        env.define(node.name, new RayFunction(node.name, node.params, node.body, env));
        return null;
      }

      case 'IfStmt': {
        if (truthy(this.evalNode(node.cond, env))) {
          return this.execBlock(node.then.body, new Env(env));
        }
        if (node.else) return this.execNode(node.else, env);
        return null;
      }

      case 'WhileStmt': {
        let last: Value = null;
        while (truthy(this.evalNode(node.cond, env))) {
          try {
            last = this.execBlock(node.body.body, new Env(env));
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return last;
      }

      case 'ForStmt': {
        const iterable = this.evalNode(node.iter, env);
        let items: Value[];
        if (Array.isArray(iterable)) items = iterable;
        else if (typeof iterable === 'string') items = [...iterable] as unknown as Value[];
        else if (iterable instanceof RayDict) items = [...iterable.map.keys()] as unknown as Value[];
        else {
          throw rtError(
            `برایِ تکرار فقط روی لیست، رشته و دیکشنری کار می‌کند`,
            `for loops iterate over lists, strings and dicts only`,
            node,
          );
        }
        let last: Value = null;
        for (const item of items) {
          const scope = new Env(env);
          scope.define(node.name, item);
          try {
            last = this.execBlock(node.body.body, scope);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return last;
      }

      case 'ReturnStmt':
        throw new ReturnSignal(node.value ? this.evalNode(node.value, env) : null);

      case 'BreakStmt':
        throw new BreakSignal();

      case 'ContinueStmt':
        throw new ContinueSignal();

      case 'ThrowStmt': {
        const v = this.evalNode(node.expr, env);
        throw new ThrowSignal(v, node);
      }

      case 'TryStmt': {
        try {
          return this.execBlock(node.body.body, new Env(env));
        } catch (err) {
          let thrown: Value;
          if (err instanceof ThrowSignal) thrown = err.value;
          else if (err instanceof RayanError) {
            thrown = new RayDict([
              ['پیام', err.fa],
              ['message', err.en],
              ['خط', err.line],
              ['line', err.line],
              ['نوع', 'خطا'],
              ['type', err.kind],
            ]);
          } else throw err;

          if (node.catchBody) {
            const scope = new Env(env);
            if (node.param) scope.define(node.param, thrown);
            return this.execBlock(node.catchBody.body, scope);
          }
          return null;
        }
      }

      case 'ExprStmt':
        return this.evalNode(node.expr, env);

      case 'HtmlChunk':
        this.emitHtml(node.text);
        return null;

      case 'EchoHtml': {
        const v = this.evalNode(node.value, env);
        this.emitHtml(escapeHtml(stringify(v)));
        return null;
      }

      default:
        return this.evalNode(node, env);
    }
  }

  private execBlock(body: Node[], env: Env): Value {
    let last: Value = null;
    for (const stmt of body) last = this.execNode(stmt, env);
    return last;
  }

  // ------------------------------------------------------------------ eval

  private evalNode(node: Node, env: Env): Value {
    switch (node.kind) {
      case 'NumLit': return node.value;
      case 'StrLit': return node.value;
      case 'BoolLit': return node.value;
      case 'NullLit': return null;
      case 'IdentExpr': return env.get(node.name, node);

      case 'InterpStr': {
        let out = '';
        for (const part of node.parts) {
          out += typeof part === 'string' ? part : stringify(this.evalNode(part, env));
        }
        return out;
      }

      case 'ListLit': {
        const items: Value[] = [];
        for (const item of node.items) items.push(this.evalNode(item, env));
        return items;
      }

      case 'DictLit': {
        const dict = new RayDict();
        for (const pair of node.pairs) dict.set(pair.key, this.evalNode(pair.value, env));
        return dict;
      }

      case 'UnaryExpr': {
        const v = this.evalNode(node.operand, env);
        if (node.op === '-') {
          if (typeof v !== 'number') {
            throw rtError(`منفی فقط روی عدد کار می‌کند`, `unary minus needs a number`, node);
          }
          return -v;
        }
        return !truthy(v);
      }

      case 'LogicalExpr': {
        const left = this.evalNode(node.left, env);
        if (node.op === 'and') return truthy(left) ? this.evalNode(node.right, env) : left;
        return truthy(left) ? left : this.evalNode(node.right, env);
      }

      case 'BinaryExpr':
        return this.binary(node, env);

      case 'AssignExpr': {
        let value = this.evalNode(node.value, env);
        if (node.op !== '=') {
          const current = this.evalNode(node.target, env);
          value = this.applyBinary(node.op[0] as '+' | '-' | '*' | '/' | '%', current, value, node);
        }
        this.assignTo(node.target, value, env);
        return value;
      }

      case 'CallExpr': {
        const callee = this.evalNode(node.callee, env);
        const args = node.args.map((a) => this.evalNode(a, env));
        return this.callFunction(callee, args, node);
      }

      case 'IndexExpr': {
        const obj = this.evalNode(node.obj, env);
        const idx = this.evalNode(node.index, env);
        if (Array.isArray(obj)) {
          const i = typeof idx === 'number' ? Math.trunc(idx) : NaN;
          if (Number.isNaN(i)) throw rtError('اندیس لیست باید عدد باشد', 'list index must be a number', node);
          const real = i < 0 ? obj.length + i : i;
          if (real < 0 || real >= obj.length) {
            throw rtError(
              `اندیس ${i} خارج از محدوده لیست است (طول ${obj.length})`,
              `list index ${i} out of range (length ${obj.length})`,
              node,
            );
          }
          return obj[real];
        }
        if (typeof obj === 'string') {
          const i = typeof idx === 'number' ? Math.trunc(idx) : NaN;
          if (Number.isNaN(i)) throw rtError('اندیس رشته باید عدد باشد', 'string index must be a number', node);
          const chars = [...obj];
          const real = i < 0 ? chars.length + i : i;
          if (real < 0 || real >= chars.length) {
            throw rtError(`اندیس ${i} خارج از محدوده رشته است`, `string index ${i} out of range`, node);
          }
          return chars[real];
        }
        if (obj instanceof RayDict) {
          if (typeof idx !== 'string') throw rtError('کلید دیکشنری باید رشته باشد', 'dict key must be a string', node);
          return obj.get(idx);
        }
        throw rtError(
          `${stringify(obj, 1)} قابل اندیس‌گذاری نیست`,
          `${stringify(obj, 1)} is not indexable`,
          node,
        );
      }

      case 'MemberExpr': {
        const obj = this.evalNode(node.obj, env);
        if (obj instanceof RayDict) return obj.get(node.name);
        throw rtError(
          `روی ${stringify(obj, 1)} نمی‌شود به ویژگی «${node.name}» دسترسی داشت`,
          `cannot access property "${node.name}" on ${stringify(obj, 1)}`,
          node,
        );
      }

      case 'FnDecl':
        // As a VALUE (e.g. `برگرد تابع(){...}`) a fn declaration IS the function itself.
        return new RayFunction(node.name, node.params, node.body, env);

      default:
        throw rtError('این گره قابل ارزیابی نیست', 'node is not evaluable', node);
    }
  }

  private binary(node: Node & { kind: 'BinaryExpr' }, env: Env): Value {
    const left = this.evalNode(node.left, env);
    const right = this.evalNode(node.right, env);
    return this.applyBinary(node.op, left, right, node);
  }

  private applyBinary(op: string, left: Value, right: Value, pos: Pos): Value {
    switch (op) {
      case '+': {
        if (typeof left === 'number' && typeof right === 'number') return left + right;
        if (typeof left === 'string' || typeof right === 'string') return stringify(left) + stringify(right);
        if (Array.isArray(left) && Array.isArray(right)) return [...left, ...right];
        throw rtError(
          `جمع ${typeName(left)} و ${typeName(right)} ممکن نیست`,
          `cannot add ${typeNameEn(left)} and ${typeNameEn(right)}`,
          pos,
        );
      }
      case '-': case '*': case '/': case '%': case '**': {
        return this.arith(op, left, right, pos);
      }
      case '==': return deepEqual(left, right);
      case '!=': return !deepEqual(left, right);
      case '<': case '<=': case '>': case '>=': {
        return this.compare(op, left, right, pos);
      }
    }
    throw rtError(`عملگر ناشناخته ${op}`, `unknown operator ${op}`, pos);
  }

  private arith(op: string, left: Value, right: Value, pos: Pos): Value {
    // list/string repetition: "اب" * 3, [1] * 2
    if (op === '*') {
      if (typeof left === 'string' && typeof right === 'number') return left.repeat(Math.max(0, Math.trunc(right)));
      if (Array.isArray(left) && typeof right === 'number') {
        const out: Value[] = [];
        for (let k = 0; k < Math.max(0, Math.trunc(right)); k++) out.push(...left);
        return out;
      }
    }
    if (typeof left !== 'number' || typeof right !== 'number') {
      throw rtError(
        `عملگر «${op}» فقط روی عدد کار می‌کند`,
        `operator "${op}" works on numbers only`,
        pos,
      );
    }
    switch (op) {
      case '-': return left - right;
      case '*': return left * right;
      case '/':
        if (right === 0) throw rtError('تقسیم بر صفر!', 'division by zero', pos);
        return left / right;
      case '%':
        if (right === 0) throw rtError('باقیمانده بر صفر!', 'modulo by zero', pos);
        return left % right;
      case '**': return left ** right;
    }
    throw rtError(`عملگر ناشناخته ${op}`, `unknown operator ${op}`, pos);
  }

  private compare(op: string, left: Value, right: Value, pos: Pos): boolean {
    if (typeof left === 'number' && typeof right === 'number') {
      switch (op) {
        case '<': return left < right;
        case '<=': return left <= right;
        case '>': return left > right;
        case '>=': return left >= right;
      }
    }
    if (typeof left === 'string' && typeof right === 'string') {
      switch (op) {
        case '<': return left < right;
        case '<=': return left <= right;
        case '>': return left > right;
        case '>=': return left >= right;
      }
    }
    throw rtError(
      `مقایسه ${typeName(left)} با ${typeName(right)} ممکن نیست`,
      `cannot compare ${typeNameEn(left)} with ${typeNameEn(right)}`,
      pos,
    );
  }

  private assignTo(target: Node, value: Value, env: Env): void {
    switch (target.kind) {
      case 'IdentExpr':
        env.assign(target.name, value, target);
        return;
      case 'IndexExpr': {
        const obj = this.evalNode(target.obj, env);
        const idx = this.evalNode(target.index, env);
        if (Array.isArray(obj)) {
          const i = typeof idx === 'number' ? Math.trunc(idx) : NaN;
          if (Number.isNaN(i) || i < 0 || i >= obj.length) {
            throw rtError(`اندیس ${idx} خارج از محدوده لیست است`, `list index ${idx} out of range`, target);
          }
          obj[i] = value;
          return;
        }
        if (obj instanceof RayDict) {
          if (typeof idx !== 'string') throw rtError('کلید دیکشنری باید رشته باشد', 'dict key must be a string', target);
          obj.set(idx, value);
          return;
        }
        throw rtError('انتساب اندیسی فقط روی لیست و دیکشنری ممکن است', 'indexed assignment works on lists and dicts only', target);
      }
      case 'MemberExpr': {
        const obj = this.evalNode(target.obj, env);
        if (obj instanceof RayDict) {
          obj.set(target.name, value);
          return;
        }
        throw rtError('انتساب ویژگی فقط روی دیکشنری ممکن است', 'property assignment works on dicts only', target);
      }
      default:
        throw rtError('هدف انتساب نامعتبر است', 'invalid assignment target', target);
    }
  }

  // ------------------------------------------------------------------ call

  callFunction(callee: Value, args: Value[], pos: Pos): Value {
    if (callee instanceof NativeFunction) {
      checkArity(callee, args.length, pos);
      this.callDepth++;
      try {
        return callee.call(args, pos);
      } finally {
        this.callDepth--;
      }
    }

    if (callee instanceof RayFunction) {
      if (args.length < callee.params.filter((p) => p.def === undefined).length || args.length > callee.params.length) {
        const want = callee.params.length === 0 ? '۰' : `${callee.params.length}`;
        throw rtError(
          `تابع «${callee.name || 'بی‌نام'}» ${args.length} آرگومان گرفت، انتظار ${want} می‌رفت`,
          `function "${callee.name || 'anonymous'}" received ${args.length} argument(s), expected ${want}`,
          pos,
        );
      }
      if (this.callDepth >= MAX_CALL_DEPTH) {
        throw rtError('عمق فراخوانی خیلی زیاد شد (احتمالاً بازگشت بی‌پایان)', 'call depth exceeded (infinite recursion?)', pos);
      }
      const scope = new Env(callee.closure);
      for (let k = 0; k < callee.params.length; k++) {
        const p = callee.params[k];
        if (k < args.length) {
          scope.define(p.name, args[k]);
        } else if (p.def) {
          scope.define(p.name, this.evalNode(p.def, scope));
        } else {
          scope.define(p.name, null);
        }
      }
      this.callDepth++;
      try {
        this.execBlock((callee.body as Block).body, new Env(scope));
        return null;
      } catch (sig) {
        if (sig instanceof ReturnSignal) return sig.value;
        throw sig;
      } finally {
        this.callDepth--;
      }
    }

    throw rtError(
      `${stringify(callee, 1)} تابع نیست و قابل فراخوانی نیست`,
      `${stringify(callee, 1)} is not callable`,
      pos,
    );
  }
}

// keep imports used (type-only re-exports for API consumers)
export { formatNumber, stringify };
