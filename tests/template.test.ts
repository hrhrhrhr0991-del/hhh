import { describe, it, expect } from 'vitest';
import { parseTemplate, renderTemplate } from '../src/template';
import { RayDict, Value } from '../src/values';

describe('template parser', () => {
  it('splits html, code and echo parts', () => {
    const parts = parseTemplate('الف<?ری x = 1 ?>ب<?ری= x ?>ج');
    expect(parts.map((p) => p.kind)).toEqual(['html', 'code', 'html', 'echo', 'html']);
    expect(parts[0].text).toBe('الف');
    expect(parts[1].text).toBe('x = 1');
    expect(parts[3].text).toBe('x');
  });

  it('accepts rayan and PHP-style tags', () => {
    const a = parseTemplate('<?rayan x = 1 ?><?= 2 ?>');
    expect(a.map((p) => p.kind)).toEqual(['code', 'echo']);
  });

  it('keeps a lone <? as literal html', () => {
    const parts = parseTemplate('a<? b');
    expect(parts).toHaveLength(1);
    expect(parts[0].kind).toBe('html');
    expect(parts[0].text).toBe('a<? b');
  });

  it('throws on unclosed blocks', () => {
    expect(() => parseTemplate('<?ری x = 1')).toThrow(/\?> بسته نشد|missing/);
  });

  it('tracks template line numbers', () => {
    const parts = parseTemplate('line1\nline2\n<?ری x = 1 ?>');
    expect(parts[1].line).toBe(3);
  });
});

describe('template renderer', () => {
  it('runs چاپ into raw output', () => {
    const r = renderTemplate('سلام <?ری چاپ("دنیا") ?>!');
    expect(r.error).toBeUndefined();
    expect(r.html).toBe('سلام دنیا\n!');
  });

  it('echoes expressions with HTML escaping', () => {
    const r = renderTemplate('<?= "<b>متن</b>" ?>');
    expect(r.html).toBe('&lt;b&gt;متن&lt;/b&gt;');
  });

  it('shares variables across blocks (PHP-style page state)', () => {
    const r = renderTemplate('<?ری x = ۲ * ۳ ?>نتیجه: <?ری= x + ۱ ?>');
    expect(r.html).toBe('نتیجه: 7');
  });

  it('loops around HTML chunks', () => {
    const src = '<ul><?ری برای هر عدد در محدوده(۳) { ?><li><?= عدد ?></li><?ری } ?></ul>';
    const r = renderTemplate(src);
    expect(r.html).toBe('<ul><li>0</li><li>1</li><li>2</li></ul>');
  });

  it('controls HTML flow with if/else blocks', () => {
    const yes = renderTemplate('<?ری اگر درست { ?>بله<?ری } وگرنه { ?>نه<?ری } ?>');
    expect(yes.html).toBe('بله');
    const no = renderTemplate('<?ری اگر نادرست { ?>بله<?ری } وگرنه { ?>نه<?ری } ?>');
    expect(no.html).toBe('نه');
  });

  it('injects the bilingual request dict', () => {
    const params = new RayDict([['نام', 'سارا']]);
    const req = new RayDict<Value>([['پارامترها', params], ['مسیر', '/سلام']]);
    const r = renderTemplate('<?ری= درخواست["پارامترها"]["نام"] ?>@<?ری= درخواست["مسیر"] ?>', { request: req });
    expect(r.html).toBe('سارا@/سلام');
  });

  it('passes Persian digits through untouched', () => {
    const r = renderTemplate('<?= اعداد_فارسی(رشته(۲۵ * ۴)) ?>');
    expect(r.html).toBe('۱۰۰');
  });

  it('reports runtime errors in the result', () => {
    const r = renderTemplate('<?ری x = 1 / 0 ?>');
    expect(r.error).toBeDefined();
    expect(r.error!.en).toMatch(/division by zero/);
  });

  it('reports parse errors with template position', () => {
    const r = renderTemplate('خبر\n<?ری اگر { ?>');
    expect(r.error).toBeDefined();
  });
});
