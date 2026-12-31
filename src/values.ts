/**
 * Rayan runtime values, environments and control-flow signals.
 */

import { Node } from './ast';
import { RayanError } from './errors';

/** A Rayan dictionary — string keys, insertion ordered. */
export class RayDict {
  readonly map = new Map<string, Value>();
  constructor(entries?: Iterable<[string, Value]>) {
    if (entries) for (const [k, v] of entries) this.map.set(k, v);
  }
  get(key: string): Value { return this.map.has(key) ? (this.map.get(key) as Value) : null; }
  set(key: string, value: Value): void { this.map.set(key, value); }
  has(key: string): boolean { return this.map.has(key); }
  get size(): number { return this.map.size; }
}

/** User-defined function with its captured environment (closure). */
export class RayFunction {
  constructor(
    readonly name: string,
    readonly params: Array<{ name: string; def?: Node }>,
    readonly body: Node,
    readonly closure: Env,
  ) {}
}

/** Builtin (native) function implemented in TypeScript. */
export class NativeFunction {
  constructor(
    readonly fa: string,
    readonly en: string,
    readonly minArgs: number,
    readonly maxArgs: number, // Infinity allowed
    readonly call: (args: Value[], pos: Pos) => Value,
  ) {}

  get displayName(): string {
    return `${this.fa} / ${this.en}`;
  }
}

export interface Pos { line: number; col: number; }

export type Value = number | string | boolean | null | Value[] | RayDict | RayFunction | NativeFunction;

// --- control-flow signals (never leak to users) -----------------------------

export class BreakSignal {}
export class ContinueSignal {}
export class ReturnSignal {
  constructor(readonly value: Value) {}
}
/** Carries a user-thrown value (`پرتاب ...` / throw ...). */
export class ThrowSignal {
  constructor(readonly value: Value, readonly pos: Pos) {}
}

// --- environments ------------------------------------------------------------

export class Env {
  private vars = new Map<string, Value>();

  constructor(readonly parent: Env | null = null) {}

  get(name: string, pos: Pos): Value {
    let env: Env | null = this;
    while (env) {
      if (env.vars.has(name)) return env.vars.get(name) as Value;
      env = env.parent;
    }
    throw new RayanError(
      'runtime',
      `متغیر «${name}» تعریف نشده`,
      `undefined variable "${name}"`,
      pos.line,
      pos.col,
    );
  }

  /** Creates or updates: updates in the nearest defining scope, else here. */
  assign(name: string, value: Value, pos: Pos): void {
    let env: Env | null = this;
    while (env) {
      if (env.vars.has(name)) {
        env.vars.set(name, value);
        return;
      }
      env = env.parent;
    }
    this.vars.set(name, value);
  }

  define(name: string, value: Value): void {
    this.vars.set(name, value);
  }

  has(name: string): boolean {
    let env: Env | null = this;
    while (env) {
      if (env.vars.has(name)) return true;
      env = env.parent;
    }
    return false;
  }
}

// --- value helpers ------------------------------------------------------------

export function typeName(v: Value): string {
  if (v === null) return 'هیچ';
  if (typeof v === 'number') return 'عدد';
  if (typeof v === 'string') return 'رشته';
  if (typeof v === 'boolean') return 'بولی';
  if (Array.isArray(v)) return 'لیست';
  if (v instanceof RayDict) return 'دیکشنری';
  if (v instanceof RayFunction || v instanceof NativeFunction) return 'تابع';
  return 'ناشناخته';
}

export function typeNameEn(v: Value): string {
  if (v === null) return 'null';
  if (typeof v === 'number') return 'number';
  if (typeof v === 'string') return 'string';
  if (typeof v === 'boolean') return 'boolean';
  if (Array.isArray(v)) return 'list';
  if (v instanceof RayDict) return 'dict';
  if (v instanceof RayFunction || v instanceof NativeFunction) return 'function';
  return 'unknown';
}

/** Renders a value the way چاپ / print shows it. */
export function stringify(v: Value, depth = 0): string {
  if (v === null) return 'هیچ';
  if (typeof v === 'number') return formatNumber(v);
  if (typeof v === 'string') return depth === 0 ? v : `"${v}"`;
  if (typeof v === 'boolean') return v ? 'درست' : 'نادرست';
  if (Array.isArray(v)) return `[${v.map((x) => stringify(x, depth + 1)).join(', ')}]`;
  if (v instanceof RayDict) {
    return `{${[...v.map.entries()].map(([k, x]) => `${k}: ${stringify(x, depth + 1)}`).join(', ')}}`;
  }
  if (v instanceof RayFunction) return `<تابع ${v.name || 'بی‌نام'}>`;
  if (v instanceof NativeFunction) return `<تابع آماده ${v.displayName}>`;
  return String(v);
}

export function formatNumber(n: number): string {
  if (Number.isNaN(n)) return 'ناعدد';
  if (!Number.isFinite(n)) return n > 0 ? 'بی‌نهایت' : '-بی‌نهایت';
  return Number.isInteger(n) ? String(n) : String(n);
}

/** Python-like truthiness. */
export function truthy(v: Value): boolean {
  if (v === null || v === false) return false;
  if (v === true) return true;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof RayDict) return v.size > 0;
  return true;
}

export function deepEqual(a: Value, b: Value): boolean {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return a === b;
  if (typeof a === 'string' && typeof b === 'string') return a === b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return a === b;
  if (a === null && b === null) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  }
  if (a instanceof RayDict && b instanceof RayDict) {
    if (a.size !== b.size) return false;
    for (const [k, v] of a.map) {
      if (!b.has(k) || !deepEqual(v, b.get(k))) return false;
    }
    return true;
  }
  return false;
}

/** HTML-escapes a string (& < > " ') — used by templates and the web server. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Throws a runtime error with both spellings. */
export function rtError(fa: string, en: string, pos: Pos): RayanError {
  return new RayanError('runtime', fa, en, pos.line, pos.col);
}

export function argError(fa: string, en: string, fn: string, got: number, want: string, pos: Pos): RayanError {
  return new RayanError(
    'runtime',
    `${fa} — تابع «${fn}» ${got} آرگومان گرفت، انتظار ${want} می‌رفت`,
    `${en} — function "${fn}" received ${got} argument(s), expected ${want}`,
    pos.line,
    pos.col,
  );
}
