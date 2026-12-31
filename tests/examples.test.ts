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
  });
});
