/**
 * Rayan template engine — `ری.html` files mix plain HTML with `<?ری ... ?>`
 * code blocks and `<?ری= ... ?>` / `<?= ... ?>` echo shortcuts, exactly like
 * PHP — but bilingual.
 *
 * Syntax:
 *   <?ری statement ?>            → code block (statements)
 *   <?rayan statement ?>         → English spelling of the opener
 *   <?ری= expr ?>                → echo shortcut (auto HTML-escaped)
 *   <?= expr ?>                  → PHP-style shorthand, same behavior
 *   The closing tag is always `?>`.
 *
 * HOW IT WORKS (the PHP trick):
 * The WHOLE template compiles into ONE Rayan program — HTML runs become
 * `HtmlChunk` nodes and echoes become `EchoHtml` nodes inside the same AST.
 * That is why flow control can span across blocks:
 *
 *   <?ری اگر شرط { ?>   HTML-A   <?ری } وگرنه { ?>   HTML-B   <?ری } ?>
 *
 * compiles to  `if cond { chunk(A) } else { chunk(B) }` — braces balance
 * across the whole file, variables persist page-wide, and one fresh
 * Interpreter is created per render (no state leaks between requests).
 */

import { Parser } from './parser';
import { Lexer } from './lexer';
import { Interpreter } from './interpreter';
import { RayanError } from './errors';
import { escapeHtml, stringify, RayDict, NativeFunction } from './values';
import { Program } from './ast';
import { Token, TokenType } from './tokens';

export type TemplatePartKind = 'html' | 'code' | 'echo';

export interface TemplatePart {
  kind: TemplatePartKind;
  text: string;
  /** 1-based line in the template source where this part starts. */
  line: number;
}

/** Splits a template source into html / code / echo parts. */
export function parseTemplate(source: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  let i = 0;
  let line = 1;
  let htmlBuf = '';

  const countNewlines = (s: string): void => {
    for (const c of s) if (c === '\n') line++;
  };

  const flushHtml = (): void => {
    if (htmlBuf.length > 0) {
      parts.push({ kind: 'html', text: htmlBuf, line });
      htmlBuf = '';
    }
  };

  while (i < source.length) {
    const open = source.indexOf('<?', i);
    if (open === -1) {
      htmlBuf += source.slice(i);
      countNewlines(source.slice(i));
      flushHtml();
      break;
    }

    htmlBuf += source.slice(i, open);
    countNewlines(source.slice(i, open));

    const after = open + 2;
    let kind: TemplatePartKind | null = null;
    let codeStart = -1;

    if (source[after] === '=') {
      // PHP-style shorthand: <?= expr ?>
      kind = 'echo';
      codeStart = after + 1;
    } else if (source.startsWith('ری', after)) {
      if (source[after + 2] === '=') {
        kind = 'echo';      // <?ری= expr ?>
        codeStart = after + 3;
      } else {
        kind = 'code';      // <?ری statements ?>
        codeStart = after + 2;
      }
    } else if (source.startsWith('rayan', after)) {
      if (source[after + 5] === '=') {
        kind = 'echo';      // <?rayan= expr ?>
        codeStart = after + 6;
      } else {
        kind = 'code';      // <?rayan statements ?>
        codeStart = after + 5;
      }
    }

    if (kind === null) {
      // A lone `<?` is not one of our tags — keep it as literal HTML text.
      htmlBuf += '<?';
      i = after;
      continue;
    }

    const close = source.indexOf('?>', codeStart);
    if (close === -1) {
      throw new RayanError(
        'parse',
        `بلوک کد قالب با «?>» بسته نشد (از خط ${line})`,
        `template code block is missing "?>" (started at line ${line})`,
        line,
        1,
      );
    }

    flushHtml();
    const code = source.slice(codeStart, close);
    parts.push({ kind, text: code.trim(), line });
    countNewlines(source.slice(codeStart, close + 2));
    i = close + 2;
  }

  return parts;
}

/**
 * Compiles template parts into ONE token stream — the PHP trick that lets
 * control flow span across blocks.
 *
 *  - an html run  → `__chunk("…")` call (string token, no escaping issues)
 *  - a code block → its tokens, inlined as-is
 *  - an echo      → `__echo(expr)` call
 *
 * Because every part feeds the SAME parser, `<?ری اگر شرط { ?>HTML<?ری } ?>`
 * produces a balanced `if { chunk(...) }` — exactly like PHP.
 */
function compileProgram(parts: TemplatePart[]): Program {
  const tokens: Token[] = [];

  const id = (name: string, line: number): Token => ({ type: TokenType.Identifier, lexeme: name, line, col: 1 });
  const punct = (type: TokenType, lexeme: string, line: number): Token => ({ type, lexeme, line, col: 1 });

  for (const part of parts) {
    if (part.kind === 'html') {
      if (part.text === '') continue;
      tokens.push(id('__chunk', part.line));
      tokens.push(punct(TokenType.LParen, '(', part.line));
      tokens.push({
        type: TokenType.String,
        lexeme: '',
        parts: [{ t: 's', v: part.text }],
        interp: false,
        line: part.line,
        col: 1,
      });
      tokens.push(punct(TokenType.RParen, ')', part.line));
      continue;
    }

    const sub = new Lexer(part.text).tokenize();
    const inner = sub.slice(0, -1); // drop EOF

    if (part.kind === 'echo') {
      tokens.push(id('__echo', part.line));
      tokens.push(punct(TokenType.LParen, '(', part.line));
      tokens.push(...inner);
      tokens.push(punct(TokenType.RParen, ')', part.line));
      continue;
    }

    tokens.push(...inner);
  }

  tokens.push({ type: TokenType.EOF, lexeme: '', line: 1, col: 1 });
  return new Parser(tokens).parseProgram();
}

/** Internal natives used by compiled templates (never rendered to users). */
function makeTemplateNatives(out: string[]): NativeFunction[] {
  return [
    new NativeFunction('__chunk', '__chunk', 1, 1, (args) => {
      out.push(stringify(args[0]));
      return null;
    }),
    new NativeFunction('__echo', '__echo', 1, 1, (args) => {
      out.push(escapeHtml(stringify(args[0])));
      return null;
    }),
  ];
}

export interface RenderOptions {
  /** Injected as the bilingual `درخواست` / `request` dict (web server). */
  request?: RayDict;
}

export interface RenderResult {
  html: string;
  error?: RayanError;
}

/**
 * Renders a template to HTML. `چاپ` inside code blocks appends raw text
 * (with a newline); echo blocks append auto-escaped values; HTML runs are
 * emitted verbatim.
 */
export function renderTemplate(source: string, opts: RenderOptions = {}): RenderResult {
  try {
    const parts = parseTemplate(source);
    const program = compileProgram(parts);

    const out: string[] = [];
    const interp = new Interpreter({
      // چاپ inside templates behaves like PHP's echo with a trailing newline.
      print: (t) => { out.push(t); out.push('\n'); },
      // Template nodes append EXACTLY — no newline added.
      emit: (t) => { out.push(t); },
    });
    for (const fn of makeTemplateNatives(out)) {
      interp.globals.define(fn.fa, fn);
      interp.globals.define(fn.en, fn);
    }

    if (opts.request) {
      interp.globals.define('درخواست', opts.request);
      interp.globals.define('request', opts.request);
    }

    interp.runProgram(program);
    return { html: out.join('') };
  } catch (err) {
    const error = err instanceof RayanError
      ? err
      : new RayanError('runtime', 'خطای ناشناخته در رندر قالب', 'unknown error while rendering the template', 0, 0);
    return { html: '', error };
  }
}
