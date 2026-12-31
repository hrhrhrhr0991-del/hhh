import { describe, it, expect } from 'vitest';
import { Lexer } from '../src/lexer';
import { TokenType } from '../src/tokens';

function lex(src: string) {
  return new Lexer(src).tokenize();
}

describe('lexer', () => {
  it('tokenizes english keywords', () => {
    const t = lex('if else while for in return fn');
    expect(t.filter((x) => x.type !== TokenType.EOF).map((x) => x.keyword)).toEqual(['if', 'else', 'while', 'for', 'in', 'return', 'fn']);
  });

  it('tokenizes persian keywords (primary spelling)', () => {
    const t = lex('اگر وگرنه تاوقندیکه برای در برگرد تابع');
    expect(t.filter((x) => x.type !== TokenType.EOF).map((x) => x.keyword)).toEqual(['if', 'else', 'while', 'for', 'in', 'return', 'fn']);
  });

  it('matches keywords containing ZWNJ (نیم‌فاصله)', () => {
    const t = lex('تاوقندی\u200Cکه x > 0');
    expect(t[0].keyword).toBe('while');
    // but identifiers keep their original letters
    const id = lex('نام\u200Cخانوادگی = 1')[0];
    expect(id.type).toBe(TokenType.Identifier);
    expect(id.lexeme).toBe('نام\u200Cخانوادگی');
  });

  it('reads persian and arabic-indic digits as numbers', () => {
    expect(lex('۱۲۳')[0].number).toBe(123);
    expect(lex('٠٧')[0].number).toBe(7);
    expect(lex('۱۲٫۵')[0].number).toBe(12.5);
    expect(lex('12.5')[0].number).toBe(12.5);
  });

  it('handles string escapes', () => {
    const t = lex('"a\\nb"')[0];
    expect(t.parts).toEqual([{ t: 's', v: 'a\nb' }]);
    expect(t.interp).toBe(false);
  });

  it('detects interpolation parts in double-quoted strings', () => {
    const t = lex('"سلام ${name} عزیز"')[0];
    expect(t.interp).toBe(true);
    expect(t.parts).toEqual([
      { t: 's', v: 'سلام ' },
      { t: 'c', v: 'name' },
      { t: 's', v: ' عزیز' },
    ]);
  });

  it('keeps single-quoted strings raw (no interpolation)', () => {
    const t = lex("'${x}'")[0];
    expect(t.interp).toBe(false);
    expect(t.parts).toEqual([{ t: 's', v: '${x}' }]);
  });

  it('supports # and // and /* */ comments', () => {
    const t = lex('# خط اول\nx = 1 // دوبعدی\n/* بلوک */ y = 2');
    const names = t.map((x) => x.lexeme);
    expect(names).toContain('x');
    expect(names).toContain('y');
    expect(names.join(' ')).not.toContain('خط');
  });

  it('tracks line and column', () => {
    const t = lex('a\n  b');
    expect(t[0].line).toBe(1);
    expect(t[1].line).toBe(2);
    expect(t[1].col).toBe(3);
  });

  it('throws on unterminated strings', () => {
    expect(() => lex('"سلام')).toThrow(/رشته بسته نشد|unterminated/);
  });

  it('throws on unknown characters', () => {
    expect(() => lex('x ~ 1')).toThrow(/کاراکتر ناشناخته|unexpected character/);
  });
});
