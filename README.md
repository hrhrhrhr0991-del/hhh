<div dir="rtl">

# 🌟 رایان — زبان برنامه‌نویسی دوزبانه فارسی/انگلیسی

<div dir="ltr">

**Rayan** — the first bilingual programming language: Persian + English.
A complete language: lexer → parser → AST → tree-walking interpreter → REPL → CLI.

</div>

![version](https://img.shields.io/badge/version-0.1.0-blue) ![tests](https://img.shields.io/badge/tests-vitest-green) ![license](https://img.shields.io/badge/license-MIT-orange) ![node](https://img.shields.io/badge/node-≥18-red)

<div dir="rtl">

## چرا رایان؟

میلیون‌ها فارسی‌زبان برنامه‌نویسی را با کلمات کلیدی انگلیسی یاد می‌گیرند — `if`، `while`، `return`... رایان اولین زبانی است که **کاملاً دوزبانه** است: هر کلمه کلیدی، هر تابع استاندارد و هر پیام خطا، هم فارسی است و هم انگلیسی. کد را به هر زبانی بنویس، رایان اجرایش می‌کند.

```rayan
تابع میانگین(اعداد) {
    جمع_کل = ۰
    برای هر عدد در اعداد {
        جمع_کل += عدد
    }
    برگرد جمع_کل / طول(اعداد)
}

نمرات = [۱۸, ۲۰, ۱۶.۵, ۱۹]
چاپ("میانگین: ${گرد(میانگین(نمرات), 2)}")
```

همین کد با املای انگلیسی هم اجرا می‌شود:

```rayan
function avg(nums) {
    total = 0
    for each n in nums { total += n }
    return total / len(nums)
}
```

## شروع سریع

```bash
npm install          # نصب وابستگی‌ها
npm run build        # ساخت
npm test             # تست‌ها

node dist/cli.js run examples/سلام.ری    # اجرای اولین برنامه
node dist/cli.js repl                     # محیط تعاملی
```

قابلیت‌های نسخه ۰.۱:

- ✅ **شناسه‌های فارسی**: متغیرها می‌توانند فارسی باشند — `مجموع_کل = ۱۰۰`
- ✅ **اعداد فارسی**: `۱۲۳`, `۱۲٫۵`, `٠٧` همه پشتیبانی می‌شوند
- ✅ **نیم‌فاصله**: `تاوقندی‌که` با یا بدون نیم‌فاصله یکی است
- ✅ **رشته با درج متغیر**: `"سلام ${نام} عزیز"`
- ✅ توابع، closure، پارامتر پیش‌فرض، بازگشت
- ✅ لیست و دیکشنری + اندیس منفی + ۳۵+ تابع استاندارد دوزبانه
- ✅ مدیریت خطا با `تلاش / بگیر / پرتاب` و خطاهای دوزبانه با نشانه‌گذاری سطر و ستون
- ✅ REPL تعاملی فارسی و CLI با کد خروج استاندارد

## جدول کلمات کلیدی

| فارسی | English | فارسی | English |
|---|---|---|---|
| تابع | fn / function | اگر | if |
| وگرنه / والا | else | تاوقندیکه | while |
| برای … هر … در | for each … in | برگرد | return |
| شکن | break | ادامه | continue |
| درست | true | نادرست | false |
| هیچ | null | و | and |
| یا | or | نه | not |
| تلاش | try | بگیر | catch |
| پرتاب | throw | بگذار | let |

توابع استاندارد هم دو نام دارند: `چاپ`/`print`، `طول`/`len`، `محدوده`/`range`، `مرتب`/`sort`، `قالب`/`format`، `اعداد_فارسی`/`toFaDigits` و...

## ساختار پروژه

```
src/
  lexer.ts        توکنایزر — یونیکد فارسی، اعداد فارسی، رشته با ${}
  keywords.ts     جدول کلمات کلیدی دوزبانه
  parser.ts       Recursive Descent + Pratt Parsing
  ast.ts          ساختار درختی
  interpreter.ts  Tree-walking evaluator + closures
  builtins.ts     کتابخانه استاندارد دوزبانه
  values.ts       مقادیر runtime، محیط، سیگنال‌ها
  errors.ts       خطاهای دوزبانه + نمایش سطر و ستون
  cli.ts          CLI و REPL
  index.ts        API عمومی
examples/         برنامه‌های نمونه (.ری)
tests/            تست‌های vitest
```

## نقشه راه

- [x] فاز ۱ — هسته: lexer، parser، مفسر، CLI، REPL، تست‌ها
- [ ] فاز ۲ — موتور قالب HTML (`rayan serve`) — رایان تحت وب مثل PHP!
- [ ] فاز ۳ — ماژول و ایمپورت (`استفاده "ریاضی"`)
- [ ] فاز ۴ — Bytecode VM برای سرعت ۱۰×
- [ ] فاز ۵ — افزونه VS Code با هایلایت فارسی
- [ ] فاز ۶ — Playground آنلاین و مستندات تعاملی

## مشارکت تیمی

مستندات کامل نقش‌ها و گردش‌کار تیمی در [CONTRIBUTING.md](CONTRIBUTING.md) آمده است — هر فاز به تسک‌های مستقل تقسیم شده و با PR و تست کار می‌کنیم.

## لایسنس

MIT — آزاد برای همه. 🌍

</div>
