import { Token, TokenType, StringPart } from './tokens';
import { lookupKeyword } from './keywords';
import { RayanError } from './errors';

/**
 * Rayan lexer (تواکن‌ساز).
 *
 * Features:
 *  - Persian identifiers (any Unicode letter + ZWNJ inside words)
 *  - Persian digits ۰۱۲۳۴۵۶۷۸۹ and Arabic-Indic ٠١٢٣٤٥٦٧٨٩
 *  - Persian decimal separator ٫
 *  - `#`, `//` line comments and `/* *\/` block comments
 *  - Strings with escapes; double-quoted strings support `${expr}` interpolation
 */

const PERSIAN_DIGITS: Record<string, string> = {
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

const DECIMAL_SEPARATORS = new Set(['.', '٫']);
const IDENT_START = /[\p{L}\p{Nl}_]/u;
const IDENT_CONT = /[\p{L}\p{Nl}\p{Mn}\p{Mc}\p{Nd}\u200C_]/u;

export class Lexer {
  private i = 0;
  private line = 1;
  private col = 1;
  private readonly tokens: Token[] = [];

  constructor(private readonly source: string) {}

  tokenize(): Token[] {
    while (this.i < this.source.length) {
      this.next();
    }
    this.emit({ type: TokenType.EOF, lexeme: '' });
    return this.tokens;
  }

  // --- low-level helpers -------------------------------------------------

  private peek(offset = 0): string {
    return this.source[this.i + offset] ?? '';
  }

  private advance(): string {
    const ch = this.source[this.i];
    if (ch === undefined) return '';
    this.i++;
    if (ch === '\n') {
      this.line++;
      this.col = 1;
    } else {
      this.col++;
    }
    return ch;
  }

  private mark(): { line: number; col: number } {
    return { line: this.line, col: this.col };
  }

  private emit(t: Omit<Token, 'line' | 'col'>, at?: { line: number; col: number }): void {
    const pos = at ?? this.mark();
    this.tokens.push({ ...t, line: pos.line, col: pos.col });
  }

  private error(fa: string, en: string, at?: { line: number; col: number }): RayanError {
    const pos = at ?? this.mark();
    return new RayanError('lex', fa, en, pos.line, pos.col);
  }

  // --- main scanner ------------------------------------------------------

  private next(): void {
    const ch = this.peek();
    const pos = this.mark();

    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\u200D') {
      this.advance();
      return;
    }

    // Semicolons (ASCII + Arabic) are optional separators — skipped like whitespace
    if (ch === ';' || ch === '؛') {
      this.advance();
      return;
    }

    // Comments
    if (ch === '#' || (ch === '/' && this.peek(1) === '/')) {
      while (this.i < this.source.length && this.peek() !== '\n') this.advance();
      return;
    }
    if (ch === '/' && this.peek(1) === '*') {
      this.advance();
      this.advance();
      while (this.i < this.source.length && !(this.peek() === '*' && this.peek(1) === '/')) this.advance();
      if (this.i >= this.source.length) {
        throw this.error('بلاک کامنت بسته نشد (*/ پیدا نشد)', 'unterminated block comment (missing */)', pos);
      }
      this.advance();
      this.advance();
      return;
    }

    // Numbers (ASCII, Persian and Arabic-Indic digits)
    if (/[0-9]/.test(ch) || PERSIAN_DIGITS[ch] !== undefined) {
      this.lexNumber(pos);
      return;
    }

    // Strings
    if (ch === '"' || ch === "'") {
      this.lexString(ch, pos);
      return;
    }

    // Identifiers / keywords
    if (IDENT_START.test(ch)) {
      this.lexIdentifier(pos);
      return;
    }

    // Punctuation & operators
    this.lexPunctuation(pos);
  }

  private lexNumber(pos: { line: number; col: number }): void {
    const isDigit = (ch: string) => /[0-9]/.test(ch) || PERSIAN_DIGITS[ch] !== undefined;
    let text = '';

    while (isDigit(this.peek())) {
      const ch = this.advance();
      text += PERSIAN_DIGITS[ch] ?? ch;
    }

    // Fraction part — ASCII dot or Persian decimal separator ٫
    if (DECIMAL_SEPARATORS.has(this.peek()) && isDigit(this.peek(1))) {
      text += '.';
      this.advance();
      while (isDigit(this.peek())) {
        const ch = this.advance();
        text += PERSIAN_DIGITS[ch] ?? ch;
      }
    }

    this.emit({ type: TokenType.Number, lexeme: text, number: parseFloat(text) }, pos);
  }

  private lexIdentifier(pos: { line: number; col: number }): void {
    let word = '';
    while (this.i < this.source.length && IDENT_CONT.test(this.peek())) {
      word += this.advance();
    }
    const kw = lookupKeyword(word);
    if (kw) {
      this.emit({ type: TokenType.Keyword, lexeme: word, keyword: kw }, pos);
    } else {
      this.emit({ type: TokenType.Identifier, lexeme: word }, pos);
    }
  }

  private lexPunctuation(pos: { line: number; col: number }): void {
    const c1 = this.advance();
    const c2 = c1 + this.peek();

    const two: Record<string, TokenType> = {
      '**': TokenType.Power,
      '==': TokenType.Equals,
      '!=': TokenType.NotEquals,
      '<=': TokenType.LessEq,
      '>=': TokenType.GreaterEq,
      '+=': TokenType.PlusAssign,
      '-=': TokenType.MinusAssign,
      '*=': TokenType.StarAssign,
      '/=': TokenType.SlashAssign,
      '%=': TokenType.PercentAssign,
      '&&': TokenType.And,
      '||': TokenType.Or,
    };
    const one: Record<string, TokenType> = {
      '+': TokenType.Plus,
      '-': TokenType.Minus,
      '*': TokenType.Star,
      '/': TokenType.Slash,
      '%': TokenType.Percent,
      '=': TokenType.Assign,
      '<': TokenType.Less,
      '>': TokenType.Greater,
      '!': TokenType.Not,
      '(': TokenType.LParen,
      ')': TokenType.RParen,
      '{': TokenType.LBrace,
      '}': TokenType.RBrace,
      '[': TokenType.LBracket,
      ']': TokenType.RBracket,
      ',': TokenType.Comma,
      '.': TokenType.Dot,
      ':': TokenType.Colon,
    };

    if (two[c2] !== undefined) {
      this.advance();
      this.emit({ type: two[c2], lexeme: c2 }, pos);
      return;
    }
    if (one[c1] !== undefined) {
      this.emit({ type: one[c1], lexeme: c1 }, pos);
      return;
    }
    throw this.error(
      `کاراکتر ناشناخته: «${c1}»`,
      `unexpected character: "${c1}"`,
      pos,
    );
  }

  private lexString(quote: string, pos: { line: number; col: number }): void {
    this.advance(); // opening quote
    const parts: StringPart[] = [];
    let buf = '';
    const isDouble = quote === '"';

    const flush = () => {
      if (buf.length > 0) parts.push({ t: 's', v: buf });
      buf = '';
    };

    while (true) {
      if (this.i >= this.source.length || this.peek() === '\n') {
        throw this.error('رشته بسته نشد (کوتیشن پایانی پیدا نشد)', 'unterminated string literal', pos);
      }
      const ch = this.peek();

      if (ch === quote) {
        this.advance();
        flush();
        break;
      }

      if (ch === '\\') {
        this.advance();
        const esc = this.advance();
        switch (esc) {
          case 'n': buf += '\n'; break;
          case 't': buf += '\t'; break;
          case 'r': buf += '\r'; break;
          case '0': buf += '\0'; break;
          case '\\': buf += '\\'; break;
          case '"': buf += '"'; break;
          case "'": buf += "'"; break;
          case 'u': {
            const code = this.readUnicodeEscape(pos);
            buf += code;
            break;
          }
          default:
            throw this.error(
              `ترکیب ناشناخته در رشته: \\${esc}`,
              `unknown escape sequence: \\${esc}`,
            );
        }
        continue;
      }

      if (isDouble && ch === '$' && this.peek(1) === '{') {
        flush();
        this.advance(); // $
        this.advance(); // {
        parts.push({ t: 'c', v: this.readInterpolationCode(pos) });
        continue;
      }

      buf += this.advance();
    }

    const interp = parts.some((p) => p.t === 'c');
    this.emit({ type: TokenType.String, lexeme: '', parts, interp }, pos);
  }

  private readUnicodeEscape(pos: { line: number; col: number }): string {
    if (this.peek() === '{') {
      this.advance();
      let hex = '';
      while (this.peek() !== '}' && this.peek() !== '') {
        hex += this.advance();
      }
      if (this.peek() !== '}') throw this.error('\\u ناقص', 'incomplete \\u escape', pos);
      this.advance();
      const code = parseInt(hex, 16);
      if (Number.isNaN(code)) throw this.error('کد \\u نامعتبر', 'invalid \\u code point', pos);
      return String.fromCodePoint(code);
    }
    let hex = '';
    for (let k = 0; k < 4; k++) {
      if (!/[0-9a-fA-F]/.test(this.peek())) {
        throw this.error('کد \\u باید ۴ رقم هگز باشد', '\\u escape needs 4 hex digits', pos);
      }
      hex += this.advance();
    }
    return String.fromCodePoint(parseInt(hex, 16));
  }

  private readInterpolationCode(start: { line: number; col: number }): string {
    let depth = 1;
    let code = '';
    let inStr: string | null = null;
    while (this.i < this.source.length) {
      const ch = this.advance();
      if (inStr) {
        code += ch;
        if (ch === '\\') {
          const nxt = this.advance();
          code += nxt;
          continue;
        }
        if (ch === inStr) inStr = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inStr = ch;
        code += ch;
        continue;
      }
      if (ch === '{') depth++;
      if (ch === '}') {
        depth--;
        if (depth === 0) return code;
      }
      code += ch;
    }
    throw this.error('داخل ${ } بسته نشد', 'unterminated ${...} interpolation', start);
  }
}
