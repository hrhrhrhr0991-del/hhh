/**
 * Rayan error model — every diagnostic is bilingual (فارسی / English)
 * and rendered with a source snippet that points at the offending character.
 */

export type ErrorKind = 'lex' | 'parse' | 'runtime' | 'throw';

export class RayanError extends Error {
  readonly kind: ErrorKind;
  readonly fa: string;
  readonly en: string;
  readonly line: number;
  readonly col: number;

  constructor(kind: ErrorKind, fa: string, en: string, line = 0, col = 0) {
    super(`${fa} / ${en}`);
    this.name = 'RayanError';
    this.kind = kind;
    this.fa = fa;
    this.en = en;
    this.line = line;
    this.col = col;
  }
}

/** Formats a source line with a caret under the error column. */
export function formatError(source: string, err: RayanError): string {
  const lines = source.split('\n');
  const out: string[] = [];

  const headerFa = `خطای ${kindFa(err.kind)} (خط ${err.line}، ستون ${err.col})`;
  const headerEn = `${kindEn(err.kind)} error (line ${err.line}, column ${err.col})`;
  out.push(`✖ ${headerFa}`);
  out.push(`  ${headerEn}`);
  out.push('');
  out.push(`  ${err.fa}`);
  out.push(`  ${err.en}`);

  if (err.line >= 1 && err.line <= lines.length) {
    const src = lines[err.line - 1];
    const width = charWidth(err.col);
    out.push('');
    out.push(`    ${src}`);
    out.push(`    ${' '.repeat(Math.max(0, width))}^`);
  }
  return out.join('\n');
}

function kindFa(kind: ErrorKind): string {
  switch (kind) {
    case 'lex': return 'متنی';
    case 'parse': return 'نحوی';
    case 'runtime': return 'اجرا';
    case 'throw': return 'پرتاب‌شده';
  }
}

function kindEn(kind: ErrorKind): string {
  switch (kind) {
    case 'lex': return 'lexical';
    case 'parse': return 'syntax';
    case 'runtime': return 'runtime';
    case 'throw': return 'thrown';
  }
}

function charWidth(col: number): number {
  // Columns are 1-based code-unit offsets; keep caret aligned conservatively.
  return Math.max(0, col - 1);
}
