import { describe, it, expect } from 'vitest';
import { run } from '../src/index';

function valueOf(src: string) {
  const r = run(src);
  if (r.error) throw new Error(r.prettyError);
  return r.value;
}

function outOf(src: string): string[] {
  const r = run(src);
  if (r.error) throw new Error(r.prettyError);
  return r.output;
}

describe('interpreter', () => {
  it('does arithmetic with persian and english digits', () => {
    expect(valueOf('۲ + ۳ * ۴')).toBe(14);
    expect(valueOf('2 ** 10')).toBe(1024);
    expect(valueOf('-۳ ** ۲')).toBe(-9); // unary minus binds looser than ** (like math: -(3**2))
  });

  it('handles strings, concat and interpolation', () => {
    expect(valueOf('"سلام" + " " + "دنیا"')).toBe('سلام دنیا');
    expect(valueOf('نام = "علی"; "سلام ${نام}"')).toBe('سلام علی');
    expect(valueOf('q = "اب"; q * 2')).toBe('اباب');
  });

  it('persian numbers print correctly', () => {
    expect(outOf('چاپ(۱۲ + ۱)')).toEqual(['13']);
  });

  it('supports if / else if / else (bilingual)', () => {
    const src = `
      ن = 15
      اگر ن > 18 { چاپ("بزرگ") } وگرنه اگر ن > 10 { چاپ("نوجوان") } وگرنه { چاپ("کوچک") }
    `;
    expect(outOf(src)).toEqual(['نوجوان']);
  });

  it('runs while loops with break/continue', () => {
    const src = `
      شمارنده = 0
      جمع = 0
      تاوقندیکه درست {
        شمارنده += 1
        اگر شمارنده > 10 { شکن }
        اگر شمارنده % 2 == 0 { ادامه }
        جمع += شمارنده
      }
      جمع
    `;
    expect(valueOf(src)).toBe(25); // 1+3+5+7+9
  });

  it('runs for-in loops over lists, strings and dicts', () => {
    expect(outOf('برای هر حرف در "اب" { چاپ(حرف) }')).toEqual(['ا', 'ب']);
    const src = `
      d = {"الف": 1, "ب": 2}
      مجموع = 0
      برای هر کلید در d { مجموع += d[کلید] }
      مجموع
    `;
    expect(valueOf(src)).toBe(3);
  });

  it('supports functions with closures and recursion', () => {
    const fact = `
      تابع فاکتوریل(ن) {
        اگر ن <= 1 { برگرد 1 }
        برگرد ن * فاکتوریل(ن - 1)
      }
      فاکتوریل(6)
    `;
    expect(valueOf(fact)).toBe(720);

    const counter = `
      تابع سازنده() {
        شمارش = 0
        برگرد تابع() { شمارش += 1; برگرد شمارش }
      }
      افزایش = سازنده()
      افزایش()
      افزایش()
      افزایش()
    `;
    expect(valueOf(counter)).toBe(3);
  });

  it('supports default parameters', () => {
    expect(valueOf('تابع سلام(نام = "مهمان") { برگرد "سلام ${نام}" }; سلام()')).toBe('سلام مهمان');
    expect(valueOf('تابع سلام(نام = "مهمان") { برگرد "سلام ${نام}" }; سلام("سارا")')).toBe('سلام سارا');
  });

  it('handles lists and dicts with index assignment', () => {
    const src = `
      اعداد = [۳, ۱, ۲]
      اعداد[0] = ۵
      d = {"الف": 1}
      d["ب"] = ۲
      d.الف = 10
      [اعداد[0], d["ب"], d.الف]
    `;
    expect(valueOf(src)).toEqual([5, 2, 10]);
  });

  it('negative index for lists and strings', () => {
    expect(valueOf('a = [1,2,3]; a[-1]')).toBe(3);
    expect(valueOf('"سلام"[0]')).toBe('س');
    expect(valueOf('"سلام"[-1]')).toBe('م');
  });

  it('try / catch / throw (bilingual errors as dicts)', () => {
    const src = `
      تلاش {
        پرتاب {"پیام": "انفجار!", "کد": 42}
        چاپ("نرسیدم")
      } بگیر (خطا) {
        چاپ("گرفتم: \${خطا["پیام"]} کد=\${خطا["کد"]}")
      }
    `;
    expect(outOf(src)[0]).toContain('انفجار');
    expect(outOf(src)[0]).toContain('42');
  });

  it('catches runtime errors too (division by zero)', () => {
    const src = `
      نتیجه = "نامشخص"
      تلاش {
        x = 1 / 0
      } بگیر (خطا) {
        نتیجه = خطا["message"]
      }
      نتیجه
    `;
    expect(valueOf(src)).toContain('division by zero');
  });

  it('undefined variables raise bilingual errors', () => {
    const r = run('چاپ(نامعلوم)');
    expect(r.error).toBeDefined();
    expect(r.error!.fa).toContain('نامعلوم');
    expect(r.error!.en).toContain('نامعلوم');
  });

  it('builtins work under both names', () => {
    expect(valueOf('طول("سلام")')).toBe(4);
    expect(valueOf('len("سلام")')).toBe(4);
    expect(valueOf('محدوده(1, 6)')).toEqual([1, 2, 3, 4, 5]);
    expect(valueOf('range(3)')).toEqual([0, 1, 2]);
    expect(valueOf('مرتب([3,1,2])')).toEqual([1, 2, 3]);
    expect(valueOf('sum([1,2,3])')).toBe(6);
    expect(valueOf('قالب("{0} و {1}", "شب", "روز")')).toBe('شب و روز');
    expect(valueOf('اعداد_فارسی(123)')).toBe('۱۲۳');
    expect(valueOf('toEnDigits("۱۲۳")')).toBe('123');
    expect(valueOf('نوع(1)')).toBe('عدد');
    expect(valueOf('type("s")')).toBe('رشته');
    // عدد() parses Persian digits and the ٫ decimal separator too
    expect(valueOf('عدد("۱۲٫۵")')).toBe(12.5);
    expect(valueOf('عدد("۴۲") + ۱')).toBe(43);
  });

  it('truthiness is python-like', () => {
    expect(valueOf('اگر 0 { برگرد "yes" } وگرنه { برگرد "no" }')).toBe('no');
    expect(valueOf('اگر "" { برگرد "yes" } وگرنه { برگرد "no" }')).toBe('no');
    expect(valueOf('اگر هیچ { برگرد "yes" } وگرنه { برگرد "no" }')).toBe('no');
    expect(valueOf('اگر [1] { برگرد "yes" } وگرنه { برگرد "no" }')).toBe('yes');
  });

  it('deep equality on lists and dicts', () => {
    expect(valueOf('[1, [2]] == [1, [2]]')).toBe(true);
    expect(valueOf('x = {"a":1} != {"a":2}')).toBe(true);
  });

  it('infinite recursion is caught', () => {
    const r = run('تابع f() { برگرد f() }; f()');
    expect(r.error).toBeDefined();
    expect(r.error!.en).toMatch(/depth|recursion/);
  });

  it('logical operators short-circuit', () => {
    expect(valueOf('هیچ و (1 / 0)')).toBe(null);
    expect(valueOf('درست یا (1 / 0)')).toBe(true);
  });
});
