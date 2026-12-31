import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { run } from '../src/index';

const examplesDir = path.join(__dirname, '..', 'examples');

function runExample(name: string): string[] {
  const source = fs.readFileSync(path.join(examplesDir, name), 'utf8');
  const r = run(source);
  if (r.error) throw new Error(r.prettyError);
  return r.output;
}

describe('examples (.ری files)', () => {
  it('سلام.ری greets the world', () => {
    const out = runExample('سلام.ری');
    expect(out.length).toBeGreaterThan(0);
    expect(out.join('\n')).toContain('سلام');
  });

  it('فاکتوریل.ری computes factorials', () => {
    const out = runExample('فاکتوریل.ری');
    expect(out.join('\n')).toContain('720');
  });

  it('فیبوناچی.ری prints the sequence', () => {
    const out = runExample('فیبوناچی.ری');
    const joined = out.join('\n');
    expect(joined).toContain('89'); // 12th term starting [0, 1, ...]
  });

  it('نمرات.ری computes class statistics', () => {
    const out = runExample('نمرات.ری');
    const joined = out.join('\n');
    expect(joined).toContain('میانگین');
    expect(joined).toContain('ممتاز');
    // sorted descending: مریم (20) must appear before رضا (14)
    expect(joined.indexOf('مریم')).toBeLessThan(joined.indexOf('رضا'));
  });

  it('برج_هانوی.ری solves the tower with 7 moves', () => {
    const out = runExample('برج_هانوی.ری');
    const moves = out.filter((l) => l.startsWith('دیسک '));
    expect(moves.length).toBe(7);
    expect(moves[0]).toContain('A → C');
    expect(out.join('\n')).toContain('مجموع حرکت‌ها: 7');
  });

  it('مرتب_سریع.ری sorts numbers', () => {
    const out = runExample('مرتب_سریع.ری');
    expect(out.join('\n')).toContain('[1, 2, 2, 3, 5, 7, 8, 9]');
    expect(out.join('\n')).toContain('[1, 3, 7, 9]');
  });

  it('ماشین_حساب.ری catches a thrown bilingual error dict', () => {
    const out = runExample('ماشین_حساب.ری');
    const joined = out.join('\n');
    expect(joined).toContain('۲ + ۳  = 5');
    expect(joined).toContain('تقسیم بر صفر! (کد: 100)');
    expect(joined).toContain('برنامه ادامه پیدا کرد');
  });
});
