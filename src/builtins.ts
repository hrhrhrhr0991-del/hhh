/**
 * Rayan standard library — every builtin has a Persian AND an English name,
 * so both spellings always work side by side.
 */

import { Value, RayDict, NativeFunction, stringify, truthy, formatNumber, rtError, escapeHtml, Pos } from './values';
import { RayanError } from './errors';

export interface OutputFn { (text: string): void; }
export interface InputFn { (prompt: string): string; }

const F = NativeFunction;

function num(v: Value, fn: string, pos: Pos): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const n = Number(normDigits(v.replace(/\u200C/g, '')).trim());
    if (!Number.isNaN(n)) return n;
  }
  throw rtError(`انتظار عدد می‌رفت ولی «${stringify(v)}» دیدم`, `expected a number but got ${JSON.stringify(stringify(v))}`, pos);
}

function intArg(v: Value, fn: string, pos: Pos): number {
  const n = num(v, fn, pos);
  if (!Number.isInteger(n)) {
    throw rtError(`انتظار عدد صحیح می‌رفت ولی ${formatNumber(n)} دیدم`, `expected an integer but got ${formatNumber(n)}`, pos);
  }
  return n;
}

function listArg(v: Value, fn: string, pos: Pos): Value[] {
  if (Array.isArray(v)) return v;
  throw rtError(`انتظار لیست می‌رفت ولی ${stringify(v, 1)} دیدم`, `expected a list but got ${stringify(v, 1)}`, pos);
}

function strArg(v: Value, fn: string, pos: Pos): string {
  if (typeof v === 'string') return v;
  throw rtError(`انتظار رشته می‌رفت ولی ${stringify(v, 1)} دیدم`, `expected a string but got ${stringify(v, 1)}`, pos);
}

function dictArg(v: Value, fn: string, pos: Pos): RayDict {
  if (v instanceof RayDict) return v;
  throw rtError(`انتظار دیکشنری می‌رفت ولی ${stringify(v, 1)} دیدم`, `expected a dict but got ${stringify(v, 1)}`, pos);
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** Normalizes Persian/Arabic digits and the ٫ separator into ASCII. */
function normDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.');
}

function toFa(s: string): string {
  return s.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

function toEn(s: string): string {
  return normDigits(s);
}

/** code-point aware length (Persian text friendly) */
function cpLength(s: string): number {
  return [...s].length;
}

function cpSlice(s: string, start: number, end?: number): string {
  const arr = [...s];
  const from = start < 0 ? Math.max(0, arr.length + start) : start;
  const to = end === undefined ? arr.length : end < 0 ? arr.length + end : end;
  return arr.slice(from, to).join('');
}

export function makeBuiltins(print: OutputFn, input: InputFn | null): NativeFunction[] {
  const needInput = (fn: string, pos: Pos): InputFn => {
    if (!input) {
      throw rtError(
        `تابع «${fn}» فقط در ترمینال کار می‌کند`,
        `"${fn}" is only available in the terminal (CLI/REPL)`,
        pos,
      );
    }
    return input;
  };

  return [
    // ---- output / ورودی‌خروجی ----
    new F('چاپ', 'print', 0, Infinity, (args) => {
      print(args.map((a) => stringify(a)).join(' '));
      return null;
    }),

    new F('ورودی', 'input', 0, 1, (args, pos) => {
      const inp = needInput('ورودی / input', pos);
      return inp(args.length ? stringify(args[0]) : '');
    }),

    // ---- collections / لیست و دیکشنری ----
    new F('طول', 'len', 1, 1, (args, pos) => {
      const v = args[0];
      if (typeof v === 'string') return cpLength(v);
      if (Array.isArray(v)) return v.length;
      if (v instanceof RayDict) return v.size;
      throw rtError(`طول روی ${stringify(v, 1)} تعریف نشده`, `len() is not defined for ${stringify(v, 1)}`, pos);
    }),

    new F('افزودن', 'push', 2, Infinity, (args, pos) => {
      const list = listArg(args[0], 'افزودن / push', pos);
      for (let k = 1; k < args.length; k++) list.push(args[k]);
      return list;
    }),

    new F('برداشتن', 'pop', 1, 1, (args, pos) => {
      const list = listArg(args[0], 'برداشتن / pop', pos);
      if (list.length === 0) throw rtError('لیست خالی است — چیزی برای برداشتن نیست', 'cannot pop from an empty list', pos);
      return list.pop() as Value;
    }),

    new F('درج', 'insert', 3, 3, (args, pos) => {
      const list = listArg(args[0], 'درج / insert', pos);
      const i = intArg(args[1], 'درج / insert', pos);
      if (i < 0 || i > list.length) throw rtError(`اندیس ${i} خارج از محدوده لیست است`, `index ${i} out of range`, pos);
      list.splice(i, 0, args[2]);
      return list;
    }),

    new F('حذف', 'remove', 2, 2, (args, pos) => {
      const v = args[0];
      if (Array.isArray(v)) {
        const i = intArg(args[1], 'حذف / remove', pos);
        if (i < 0 || i >= v.length) throw rtError(`اندیس ${i} خارج از محدوده لیست است`, `index ${i} out of range`, pos);
        return v.splice(i, 1)[0] as Value;
      }
      if (v instanceof RayDict) {
        const key = strArg(args[1], 'حذف / remove', pos);
        if (!v.has(key)) throw rtError(`کلید «${key}» وجود ندارد`, `key "${key}" not found`, pos);
        const val = v.get(key);
        v.map.delete(key);
        return val;
      }
      throw rtError('حذف فقط روی لیست و دیکشنری کار می‌کند', 'remove() works on lists and dicts only', pos);
    }),

    new F('کلیدها', 'keys', 1, 1, (args, pos) => [...dictArg(args[0], 'کلیدها / keys', pos).map.keys()]),
    new F('مقادیر', 'values', 1, 1, (args, pos) => [...dictArg(args[0], 'مقادیر / values', pos).map.values()]),
    new F('دارد', 'has', 2, 2, (args, pos) => {
      const d = dictArg(args[0], 'دارد / has', pos);
      return d.has(strArg(args[1], 'دارد / has', pos));
    }),

    new F('برش', 'slice', 2, 3, (args, pos) => {
      const v = args[0];
      const start = intArg(args[1], 'برش / slice', pos);
      const end = args.length > 2 ? intArg(args[2], 'برش / slice', pos) : undefined;
      if (typeof v === 'string') return cpSlice(v, start, end);
      if (Array.isArray(v)) return v.slice(start, end);
      throw rtError('برش روی رشته و لیست کار می‌کند', 'slice() works on strings and lists', pos);
    }),

    new F('معکوس', 'reverse', 1, 1, (args, pos) => {
      const v = args[0];
      if (Array.isArray(v)) return [...v].reverse();
      if (typeof v === 'string') return [...v].reverse().join('');
      throw rtError('معکوس روی رشته و لیست کار می‌کند', 'reverse() works on strings and lists', pos);
    }),

    new F('مرتب', 'sort', 1, 2, (args, pos) => {
      const list = [...listArg(args[0], 'مرتب / sort', pos)];
      const byKey = args.length > 1 ? strArg(args[1], 'مرتب / sort', pos) : null;
      list.sort((a, b) => {
        const va = byKey && a instanceof RayDict ? a.get(byKey) : a;
        const vb = byKey && b instanceof RayDict ? b.get(byKey) : b;
        if (typeof va === 'number' && typeof vb === 'number') return va - vb;
        if (typeof va === 'string' && typeof vb === 'string') return va < vb ? -1 : va > vb ? 1 : 0;
        return 0;
      });
      return list;
    }),

    new F('محدوده', 'range', 1, 3, (args, pos) => {
      const out: Value[] = [];
      let from = 0, to = 0, step = 1;
      if (args.length === 1) to = intArg(args[0], 'محدوده / range', pos);
      else {
        from = intArg(args[0], 'محدوده / range', pos);
        to = intArg(args[1], 'محدوده / range', pos);
        if (args.length > 2) step = intArg(args[2], 'محدوده / range', pos);
      }
      if (step === 0) throw rtError('گام محدوده نمی‌تواند صفر باشد', 'range step cannot be zero', pos);
      if (step > 0) for (let x = from; x < to; x += step) out.push(x);
      else for (let x = from; x > to; x += step) out.push(x);
      return out;
    }),

    // ---- numbers / ریاضی ----
    new F('جمع', 'sum', 1, 1, (args, pos) => {
      const list = listArg(args[0], 'جمع / sum', pos);
      let acc = 0;
      for (const v of list) acc += num(v, 'جمع / sum', pos);
      return acc;
    }),
    new F('کمینه', 'min', 1, 1, (args, pos) => {
      const list = listArg(args[0], 'کمینه / min', pos);
      if (list.length === 0) throw rtError('کمینه روی لیست خالی تعریف نشده', 'min() of an empty list', pos);
      return Math.min(...list.map((v) => num(v, 'کمینه / min', pos)));
    }),
    new F('بیشینه', 'max', 1, 1, (args, pos) => {
      const list = listArg(args[0], 'بیشینه / max', pos);
      if (list.length === 0) throw rtError('بیشینه روی لیست خالی تعریف نشده', 'max() of an empty list', pos);
      return Math.max(...list.map((v) => num(v, 'بیشینه / max', pos)));
    }),
    new F('گرد', 'round', 1, 2, (args, pos) => {
      const v = num(args[0], 'گرد / round', pos);
      if (args.length > 1) {
        const d = intArg(args[1], 'گرد / round', pos);
        const f = 10 ** d;
        return Math.round(v * f) / f;
      }
      return Math.round(v);
    }),
    new F('کف', 'floor', 1, 1, (args, pos) => Math.floor(num(args[0], 'کف / floor', pos))),
    new F('سقف', 'ceil', 1, 1, (args, pos) => Math.ceil(num(args[0], 'سقف / ceil', pos))),
    new F('قدرمطلق', 'abs', 1, 1, (args, pos) => Math.abs(num(args[0], 'قدرمطلق / abs', pos))),
    new F('ریشه', 'sqrt', 1, 1, (args, pos) => {
      const v = num(args[0], 'ریشه / sqrt', pos);
      if (v < 0) throw rtError('ریشه عدد منفی تعریف نشده', 'sqrt of a negative number', pos);
      return Math.sqrt(v);
    }),
    new F('تصادفی', 'random', 0, 1, (args, pos) => {
      if (args.length === 0) return Math.random();
      const n = intArg(args[0], 'تصادفی / random', pos);
      if (n <= 0) throw rtError('تصادفی(n) باید n بزرگ‌تر از صفر بگیرد', 'random(n) needs n > 0', pos);
      return Math.floor(Math.random() * n);
    }),

    // ---- strings / رشته‌ها ----
    new F('رشته', 'string', 1, 1, (args) => stringify(args[0])),
    new F('عدد', 'number', 1, 1, (args, pos) => num(args[0], 'عدد / number', pos)),
    new F('نوع', 'type', 1, 1, (args, pos) => {
      const v = args[0];
      void pos;
      if (v === null) return 'هیچ';
      if (typeof v === 'number') return 'عدد';
      if (typeof v === 'string') return 'رشته';
      if (typeof v === 'boolean') return 'بولی';
      if (Array.isArray(v)) return 'لیست';
      if (v instanceof RayDict) return 'دیکشنری';
      return 'تابع';
    }),
    new F('جدا', 'split', 2, 2, (args, pos) => {
      return strArg(args[0], 'جدا / split', pos).split(strArg(args[1], 'جدا / split', pos)) as Value[];
    }),
    new F('پیوستن', 'join', 2, 2, (args, pos) => {
      return listArg(args[0], 'پیوستن / join', pos).map((v) => stringify(v)).join(strArg(args[1], 'پیوستن / join', pos));
    }),
    new F('جایگزین', 'replace', 3, 3, (args, pos) => {
      return strArg(args[0], 'جایگزین / replace', pos).split(strArg(args[1], 'جایگزین / replace', pos)).join(strArg(args[2], 'جایگزین / replace', pos));
    }),
    new F('پیدا', 'find', 2, 2, (args, pos) => {
      return [...strArg(args[0], 'پیدا / find', pos)].join('').indexOf(strArg(args[1], 'پیدا / find', pos));
    }),
    new F('بزرگ', 'upper', 1, 1, (args, pos) => strArg(args[0], 'بزرگ / upper', pos).toUpperCase()),
    new F('کوچک', 'lower', 1, 1, (args, pos) => strArg(args[0], 'کوچک / lower', pos).toLowerCase()),
    new F('تمیز', 'trim', 1, 1, (args, pos) => strArg(args[0], 'تمیز / trim', pos).trim()),
    new F('تکرار', 'repeat', 2, 2, (args, pos) => {
      const s = strArg(args[0], 'تکرار / repeat', pos);
      const n = intArg(args[1], 'تکرار / repeat', pos);
      if (n < 0) throw rtError('تکرار با عدد منفی ممکن نیست', 'repeat count cannot be negative', pos);
      return s.repeat(n);
    }),

    // ---- formatting / قالب‌بندی ----
    new F('قالب', 'format', 1, Infinity, (args, pos) => {
      const fmt = strArg(args[0], 'قالب / format', pos);
      return fmt.replace(/\{(\d+)\}/g, (m, idx) => {
        const i = Number(idx);
        if (i >= args.length - 1) {
          throw rtError(`قالب به آرگومان شماره ${i} اشاره می‌کند که داده نشد`, `format references argument ${i} which was not provided`, pos);
        }
        return stringify(args[i + 1]);
      });
    }),
    new F('اعداد_فارسی', 'toFaDigits', 1, 1, (args, pos) => toFa(stringify(args[0]))),
    new F('اعداد_انگلیسی', 'toEnDigits', 1, 1, (args, pos) => toEn(strArg(args[0], 'اعداد_انگلیسی / toEnDigits', pos))),

    // ---- time / زمان ----
    new F('زمان', 'time', 0, 0, () => Date.now()),

    // ---- web / وب ----
    new F('گذر', 'escape_html', 1, 1, (args, pos) => {
      return escapeHtml(strArg(args[0], 'گذر / escape_html', pos));
    }),

    // ---- errors / خطاها ----
    new F('خطا', 'error', 1, 1, (args, pos) => {
      throw rtError(stringify(args[0]), stringify(args[0]), pos);
    }),
  ];
}

/** Shared guard for the interpreter's built-in arity checks. */
export function checkArity(fn: NativeFunction, got: number, pos: Pos): void {
  if (got < fn.minArgs || got > fn.maxArgs) {
    const want = fn.minArgs === fn.maxArgs
      ? `${fn.minArgs}`
      : `${fn.minArgs} تا ${fn.maxArgs === Infinity ? '∞' : fn.maxArgs}`;
    throw new RayanError(
      'runtime',
      `تابع «${fn.fa}» ${got} آرگومان گرفت، انتظار ${want} می‌رفت`,
      `function "${fn.en}" received ${got} argument(s), expected ${want}`,
      pos.line,
      pos.col,
    );
  }
}

export { F as NativeFnClass };
export type { RayanError };
