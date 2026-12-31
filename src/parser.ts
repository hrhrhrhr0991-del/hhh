/**
 * Rayan parser — recursive descent for statements, Pratt parsing for
 * expressions (operator precedence), zero dependencies.
 */

import { Lexer } from './lexer';
import { Token, TokenType } from './tokens';
import * as A from './ast';
import { RayanError } from './errors';

export class Parser {
  private i = 0;
  /** Line of the last consumed token — used for same-line expression rules. */
  private prevLine = 1;
  /** Depth of ( [ { — inside them, expressions may span lines. */
  private depth = 0;

  constructor(private readonly tokens: Token[]) {}

  static parse(source: string): A.Program {
    const tokens = new Lexer(source).tokenize();
    return new Parser(tokens).parseProgram();
  }

  // --- utilities ----------------------------------------------------------

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.i + offset, this.tokens.length - 1)];
  }

  private next(): Token {
    const t = this.tokens[this.i];
    if (t.type !== TokenType.EOF) {
      this.i++;
      this.prevLine = t.line;
    }
    return t;
  }

  /** Consumes one token without needing its value — keeps prevLine fresh. */
  private skip(): void {
    this.next();
  }

  /**
   * May the expression continue with the token at the cursor?
   * Rules (JS-ASI-like):
   *  - same line: always yes
   *  - inside ( [ { : always yes
   *  - new line: only when the token can never START a statement
   *    (binary op, closing bracket, comma, colon, dot...)
   */
  private lineContinues(): boolean {
    const t = this.peek();
    if (t.type === TokenType.EOF) return false;
    if (t.line === this.prevLine) return true;
    if (this.depth > 0) return true;
    if (t.type === TokenType.Keyword && (t.keyword === 'and' || t.keyword === 'or')) return true;
    switch (t.type) {
      case TokenType.Plus:
      case TokenType.Minus:
      case TokenType.Star:
      case TokenType.Slash:
      case TokenType.Percent:
      case TokenType.Power:
      case TokenType.Equals:
      case TokenType.NotEquals:
      case TokenType.Less:
      case TokenType.LessEq:
      case TokenType.Greater:
      case TokenType.GreaterEq:
      case TokenType.And:
      case TokenType.Or:
      case TokenType.Dot:
      case TokenType.Comma:
      case TokenType.RParen:
      case TokenType.RBracket:
      case TokenType.Colon:
      case TokenType.PlusAssign:
      case TokenType.MinusAssign:
      case TokenType.StarAssign:
      case TokenType.SlashAssign:
      case TokenType.PercentAssign:
        return true;
      default:
        return false;
    }
  }

  private at(type: TokenType): boolean {
    return this.peek().type === type;
  }

  private atKeyword(...names: string[]): boolean {
    const t = this.peek();
    return t.type === TokenType.Keyword && t.keyword !== undefined && names.includes(t.keyword);
  }

  private eat(type: TokenType): boolean {
    if (this.at(type)) {
      this.skip();
      return true;
    }
    return false;
  }

  private eatKeyword(...names: string[]): boolean {
    if (this.atKeyword(...names)) {
      this.skip();
      return true;
    }
    return false;
  }

  private expect(type: TokenType, faWhat: string, enWhat: string): Token {
    if (this.at(type)) return this.next();
    throw this.err(`انتظار «${faWhat}» می‌رفت ولی «${this.describe(this.peek())}» دیدم`, `expected ${enWhat} but found ${this.describe(this.peek())}`);
  }

  private expectKeyword(name: string, faWord: string): Token {
    if (this.atKeyword(name)) return this.next();
    throw this.err(`انتظار «${faWord}» می‌رفت`, `expected keyword "${name}"`);
  }

  private describe(t: Token): string {
    if (t.type === TokenType.EOF) return 'پایان فایل / end of file';
    if (t.type === TokenType.String) return 'رشته / string';
    return `«${t.lexeme || t.keyword || ''}»`;
  }

  private err(fa: string, en: string): RayanError {
    const t = this.peek();
    return new RayanError('parse', fa, en, t.line, t.col);
  }

  // --- program & statements ----------------------------------------------

  parseProgram(): A.Program {
    const body = this.parseStatementList(() => false);
    return { kind: 'Program', body, line: 1, col: 1 };
  }

  /** Parses statements until EOF or, when stopAtBrace, before a closing `}` (not consumed). */
  private parseStatementList(stopAtBrace: () => boolean): A.Node[] {
    const body: A.Node[] = [];
    while (true) {
      if (this.peek().type === TokenType.EOF) return body;
      if (stopAtBrace()) return body;
      body.push(this.parseStatement());
    }
  }

  private parseBlock(): A.Block {
    const open = this.expect(TokenType.LBrace, '{', '"{"');
    const body = this.parseStatementList(() => this.at(TokenType.RBrace));
    this.expect(TokenType.RBrace, '}', '"}"');
    return { kind: 'Block', body, line: open.line, col: open.col };
  }

  private parseStatement(): A.Node {
    const t = this.peek();

    if (t.type === TokenType.LBrace) return this.parseBlock();

    if (t.type === TokenType.Keyword) {
      switch (t.keyword) {
        case 'fn': return this.parseFnDecl();
        case 'if': return this.parseIf();
        case 'while': return this.parseWhile();
        case 'for': return this.parseFor();
        case 'return': return this.parseReturn();
        case 'break': { this.next(); return { kind: 'BreakStmt', line: t.line, col: t.col }; }
        case 'continue': { this.next(); return { kind: 'ContinueStmt', line: t.line, col: t.col }; }
        case 'throw': return this.parseThrow();
        case 'try': return this.parseTry();
        case 'let': {
          this.next();
          // `let x = v` behaves like plain assignment (declaration)
          return this.parseExprStmt();
        }
      }
    }

    return this.parseExprStmt();
  }

  private parseExprStmt(): A.Node {
    const start = this.peek();
    const expr = this.parseExpression();

    // assignment?  target = / += / -= / *= / /= / %=
    const t = this.peek();
    const assignOps: Partial<Record<TokenType, A.AssignOp>> = {
      [TokenType.Assign]: '=',
      [TokenType.PlusAssign]: '+=',
      [TokenType.MinusAssign]: '-=',
      [TokenType.StarAssign]: '*=',
      [TokenType.SlashAssign]: '/=',
      [TokenType.PercentAssign]: '%=',
    };
    const op = assignOps[t.type];
    if (op) {
      if (!isLValue(expr)) {
        throw this.err(
          'سمت چپ انتساب باید متغیر یا اندیس باشد',
          'left side of assignment must be a variable, index or property',
        );
      }
      this.skip(); // consume assign op
      const value = this.parseExpression();
      return {
        kind: 'ExprStmt',
        expr: { kind: 'AssignExpr', op, target: expr, value, line: start.line, col: start.col },
        line: start.line,
        col: start.col,
      };
    }

    return { kind: 'ExprStmt', expr, line: start.line, col: start.col };
  }

  private parseFnDecl(): A.FnDecl {
    const kw = this.expectKeyword('fn', 'تابع / fn');
    const nameTok = this.expect(TokenType.Identifier, 'نام تابع', 'function name');
    const params = this.parseParams();
    const body = this.parseBlock();
    return { kind: 'FnDecl', name: nameTok.lexeme, params, body, line: kw.line, col: kw.col };
  }

  private parseParams(): A.Param[] {
    this.expect(TokenType.LParen, '(', '"("');
    this.depth++;
    const params: A.Param[] = [];
    while (!this.at(TokenType.RParen)) {
      const nameTok = this.expect(TokenType.Identifier, 'نام پارامتر', 'parameter name');
      let def: A.Node | undefined;
      if (this.eat(TokenType.Assign)) {
        def = this.parseExpression();
      }
      params.push({ kind: 'Param', name: nameTok.lexeme, def, line: nameTok.line, col: nameTok.col });
      if (!this.eat(TokenType.Comma)) break;
    }
    this.expect(TokenType.RParen, ')', '")"');
    this.depth--;
    return params;
  }

  private parseIf(): A.IfStmt {
    const kw = this.expectKeyword('if', 'اگر / if');
    const cond = this.parseExpression();
    const then = this.parseBlock();

    let elseBranch: A.Node | undefined;
    if (this.eatKeyword('else', 'وگرنه / else')) {
      if (this.atKeyword('if')) {
        elseBranch = this.parseIf();
      } else {
        elseBranch = this.parseBlock();
      }
    }
    return { kind: 'IfStmt', cond, then, else: elseBranch, line: kw.line, col: kw.col };
  }

  private parseWhile(): A.WhileStmt {
    const kw = this.expectKeyword('while', 'تاوقندیکه / while');
    const cond = this.parseExpression();
    const body = this.parseBlock();
    return { kind: 'WhileStmt', cond, body, line: kw.line, col: kw.col };
  }

  private parseFor(): A.ForStmt {
    const kw = this.expectKeyword('for', 'برای / for');
    this.eatKeyword('each', 'هر / each'); // optional
    const nameTok = this.expect(TokenType.Identifier, 'نام متغیر حلقه', 'loop variable name');
    if (!this.eatKeyword('in', 'در / in')) {
      throw this.err(
        'بعد از نام حلقه انتظار «در» می‌رفت — مثال: برای هر عدد در اعداد { ... }',
        'expected "in" after loop variable — example: for each x in items { ... }',
      );
    }
    const iter = this.parseExpression();
    const body = this.parseBlock();
    return { kind: 'ForStmt', name: nameTok.lexeme, iter, body, line: kw.line, col: kw.col };
  }

  private parseReturn(): A.ReturnStmt {
    const kw = this.expectKeyword('return', 'برگرد / return');
    if (this.startsExpression()) {
      return { kind: 'ReturnStmt', value: this.parseExpression(), line: kw.line, col: kw.col };
    }
    return { kind: 'ReturnStmt', line: kw.line, col: kw.col };
  }

  private parseThrow(): A.ThrowStmt {
    const kw = this.expectKeyword('throw', 'پرتاب / throw');
    const expr = this.parseExpression();
    return { kind: 'ThrowStmt', expr, line: kw.line, col: kw.col };
  }

  private parseTry(): A.TryStmt {
    const kw = this.expectKeyword('try', 'تلاش / try');
    const body = this.parseBlock();
    this.expectKeyword('catch', 'بگیر / catch');
    let param: string | undefined;
    if (this.eat(TokenType.LParen)) {
      const nameTok = this.expect(TokenType.Identifier, 'نام خطا', 'error variable name');
      param = nameTok.lexeme;
      this.expect(TokenType.RParen, ')', '")"');
    }
    const catchBody = this.parseBlock();
    return { kind: 'TryStmt', body, param, catchBody, line: kw.line, col: kw.col };
  }

  private startsExpression(): boolean {
    const t = this.peek();
    switch (t.type) {
      case TokenType.Number:
      case TokenType.String:
      case TokenType.Identifier:
      case TokenType.LParen:
      case TokenType.LBracket:
      case TokenType.Minus:
      case TokenType.Not:
        return true;
      case TokenType.LBrace:
        return this.looksLikeDictLiteral();
      case TokenType.Keyword:
        return ['true', 'false', 'null', 'not', 'fn'].includes(t.keyword ?? '');
      default:
        return false;
    }
  }

  private looksLikeDictLiteral(): boolean {
    const t1 = this.peek(1);
    const t2 = this.peek(2);
    if (t1.type === TokenType.RBrace) return true;
    if ((t1.type === TokenType.String) && t2.type === TokenType.Colon) return true;
    if (t1.type === TokenType.Identifier && t2.type === TokenType.Colon) return true;
    if (t1.type === TokenType.Keyword && (t1.keyword === 'in' || t1.keyword === 'not') && t2.type === TokenType.Colon) return true;
    return false;
  }

  // --- expressions (Pratt) -------------------------------------------------

  parseExpression(): A.Node {
    return this.parseBinary(0);
  }

  private static PREC: Partial<Record<TokenType, number>> = {
    [TokenType.Or]: 1,          // ||  یا
    [TokenType.And]: 2,         // &&  و
    [TokenType.Equals]: 3,
    [TokenType.NotEquals]: 3,
    [TokenType.Less]: 4,
    [TokenType.LessEq]: 4,
    [TokenType.Greater]: 4,
    [TokenType.GreaterEq]: 4,
    [TokenType.Plus]: 5,
    [TokenType.Minus]: 5,
    [TokenType.Star]: 6,
    [TokenType.Slash]: 6,
    [TokenType.Percent]: 6,
    [TokenType.Power]: 7,       // ** right-associative
  };

  private opName(t: Token, type: TokenType): string | null {
    if (type === TokenType.Or) return 'or';
    if (type === TokenType.And) return 'and';
    if (type === TokenType.Keyword) {
      if (t.keyword === 'and') return 'and';
      if (t.keyword === 'or') return 'or';
      return null;
    }
    const map: Partial<Record<TokenType, A.BinaryOp>> = {
      [TokenType.Equals]: '==',
      [TokenType.NotEquals]: '!=',
      [TokenType.Less]: '<',
      [TokenType.LessEq]: '<=',
      [TokenType.Greater]: '>',
      [TokenType.GreaterEq]: '>=',
      [TokenType.Plus]: '+',
      [TokenType.Minus]: '-',
      [TokenType.Star]: '*',
      [TokenType.Slash]: '/',
      [TokenType.Percent]: '%',
      [TokenType.Power]: '**',
    };
    return map[type] ?? null;
  }

  private parseBinary(minPrec: number): A.Node {
    let left = this.parseUnary();
    left = this.parsePostfix(left);

    while (true) {
      const t = this.peek();
      const prec = t.type === TokenType.Keyword
        ? Parser.PREC[t.keyword === 'and' ? TokenType.And : t.keyword === 'or' ? TokenType.Or : TokenType.EOF]
        : Parser.PREC[t.type];
      if (prec === undefined || prec < minPrec) break;
      if (!this.lineContinues()) break;

      const op = this.opName(t, t.type);
      if (!op) break;
      this.skip();

      // ** is right-associative: equal precedence continues right side
      const nextMin = t.type === TokenType.Power ? prec : prec + 1;
      const right = this.parseBinary(nextMin);
      const pos = { line: t.line, col: t.col };

      left = op === 'and' || op === 'or'
        ? { kind: 'LogicalExpr', op, left, right, ...pos }
        : { kind: 'BinaryExpr', op: op as A.BinaryOp, left, right, ...pos };
      left = this.parsePostfix(left);
    }

    return left;
  }

  private parseUnary(): A.Node {
    const t = this.peek();

    if (t.type === TokenType.Minus) {
      this.skip();
      const operand = this.parseBinary(7); // binds tighter than ** on the left
      return { kind: 'UnaryExpr', op: '-', operand, line: t.line, col: t.col };
    }
    if (t.type === TokenType.Not || (t.type === TokenType.Keyword && t.keyword === 'not')) {
      this.skip();
      const operand = this.parseBinary(4); // comparisons bind tighter than نه
      return { kind: 'UnaryExpr', op: 'not', operand, line: t.line, col: t.col };
    }

    return this.parsePrimary();
  }

  private parsePrimary(): A.Node {
    const t = this.peek();
    const pos = { line: t.line, col: t.col };

    switch (t.type) {
      case TokenType.Number: {
        this.skip();
        return { kind: 'NumLit', value: t.number ?? 0, ...pos };
      }

      case TokenType.String: {
        this.skip();
        return this.stringFromToken(t);
      }

      case TokenType.Identifier: {
        this.skip();
        return { kind: 'IdentExpr', name: t.lexeme, ...pos };
      }

      case TokenType.LParen: {
        this.skip();
        this.depth++;
        const expr = this.parseExpression();
        this.expect(TokenType.RParen, ')', '")"');
        this.depth--;
        return expr;
      }

      case TokenType.LBracket: {
        this.skip();
        this.depth++;
        const items: A.Node[] = [];
        while (!this.at(TokenType.RBracket)) {
          items.push(this.parseExpression());
          if (!this.eat(TokenType.Comma)) break;
        }
        this.expect(TokenType.RBracket, ']', '"]"');
        this.depth--;
        return { kind: 'ListLit', items, ...pos };
      }

      case TokenType.LBrace: {
        if (!this.looksLikeDictLiteral()) {
          throw this.err(
            'اینجا انتظار عبارت می‌رفت — اگر بلوک کد می‌خواستی باید داخل شرط یا تابع باشه',
            'expected an expression here — code blocks belong inside if / fn',
          );
        }
        this.skip();
        this.depth++;
        const pairs: A.Pair[] = [];
        while (!this.at(TokenType.RBrace)) {
          const keyTok = this.next();
          const key = keyTok.type === TokenType.String
            ? (this.stringFromToken(keyTok) as A.StrLit).value
            : keyTok.lexeme;
          this.expect(TokenType.Colon, ':', '":"');
          const value = this.parseExpression();
          pairs.push({ kind: 'Pair', key, value, line: keyTok.line, col: keyTok.col });
          if (!this.eat(TokenType.Comma)) break;
        }
        this.expect(TokenType.RBrace, '}', '"}"');
        this.depth--;
        return { kind: 'DictLit', pairs, ...pos };
      }

      case TokenType.Keyword: {
        if (t.keyword === 'true') { this.skip(); return { kind: 'BoolLit', value: true, ...pos }; }
        if (t.keyword === 'false') { this.skip(); return { kind: 'BoolLit', value: false, ...pos }; }
        if (t.keyword === 'null') { this.skip(); return { kind: 'NullLit', ...pos }; }
        if (t.keyword === 'fn') return this.parseFnExpr();
        break;
      }
    }

    throw this.err(
      `انتظار عبارت می‌رفت ولی ${this.describe(t)} دیدم`,
      `expected an expression but found ${this.describe(t)}`,
    );
  }

  /** Anonymous function: fn(x) { ... } used as a value. */
  private parseFnExpr(): A.Node {
    const kw = this.expectKeyword('fn', 'تابع / fn');
    const params = this.parseParams();
    const body = this.parseBlock();
    return { kind: 'FnDecl', name: '', params, body, line: kw.line, col: kw.col };
  }

  private stringFromToken(t: Token): A.Node {
    const parts = t.parts ?? [];
    if (!t.interp) {
      return { kind: 'StrLit', value: parts.map((p) => (p.t === 's' ? p.v : '')).join(''), line: t.line, col: t.col };
    }
    const out: Array<string | A.Node> = [];
    for (const p of parts) {
      if (p.t === 's') {
        if (p.v.length > 0) out.push(p.v);
      } else {
        out.push(this.parseSubExpression(p.v, t.line, t.col));
      }
    }
    return { kind: 'InterpStr', parts: out, line: t.line, col: t.col };
  }

  /** Parses `${...}` code with a fresh lexer/parser, sharing error positions. */
  private parseSubExpression(code: string, line: number, col: number): A.Node {
    const tokens = new Lexer(code).tokenize();
    const parser = new Parser(tokens);
    const expr = parser.parseExpression();
    const rest = parser.peek();
    if (rest.type !== TokenType.EOF) {
      throw new RayanError(
        'parse',
        `داخل \${ } فقط یک عبارت مجاز است`,
        `only a single expression is allowed inside \${ }`,
        rest.line + line - 1,
        rest.col + col,
      );
    }
    return expr;
  }

  private parsePostfix(expr: A.Node): A.Node {
    while (true) {
      const t = this.peek();
      if (t.type === TokenType.LParen) {
        if (!this.lineContinues()) return expr;
        this.skip();
        this.depth++;
        const args: A.Node[] = [];
        while (!this.at(TokenType.RParen)) {
          args.push(this.parseExpression());
          if (!this.eat(TokenType.Comma)) break;
        }
        this.expect(TokenType.RParen, ')', '")"');
        this.depth--;
        expr = { kind: 'CallExpr', callee: expr, args, line: t.line, col: t.col };
        continue;
      }
      if (t.type === TokenType.LBracket) {
        if (!this.lineContinues()) return expr;
        this.skip();
        this.depth++;
        const index = this.parseExpression();
        this.expect(TokenType.RBracket, ']', '"]"');
        this.depth--;
        expr = { kind: 'IndexExpr', obj: expr, index, line: t.line, col: t.col };
        continue;
      }
      if (t.type === TokenType.Dot) {
        if (!this.lineContinues()) return expr;
        this.skip();
        const nameTok = this.expect(TokenType.Identifier, 'نام ویژگی بعد از نقطه', 'property name after "."');
        expr = { kind: 'MemberExpr', obj: expr, name: nameTok.lexeme, line: t.line, col: t.col };
        continue;
      }
      return expr;
    }
  }
}

function isLValue(node: A.Node): boolean {
  return node.kind === 'IdentExpr' || node.kind === 'IndexExpr' || node.kind === 'MemberExpr';
}
