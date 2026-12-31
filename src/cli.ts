/**
 * Rayan CLI — run scripts (.ری / .rayan / .ry) and an interactive REPL.
 *
 *   rayan run hello.ری
 *   rayan repl
 *   rayan version
 */

import * as readline from 'readline';
import * as fs from 'fs';
import * as path from 'path';
import { Lexer } from './lexer';
import { Parser } from './parser';
import { Interpreter } from './interpreter';
import { startServer, whenListening } from './server';
import { RayanError, formatError } from './errors';
import { stringify, Value } from './values';


const VERSION = '0.3.0';

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

const SUPPORTED_EXT = ['.ری', '.rayan', '.ry'];

function isColorSupported(): boolean {
  return process.stdout.isTTY && !process.env.NO_COLOR;
}

function paint(text: string, color: string): string {
  return isColorSupported() ? `${color}${text}${C.reset}` : text;
}

function printError(source: string, err: RayanError): void {
  console.error(paint(formatError(source, err), isColorSupported() ? C.red : ''));
}

function runFile(file: string): number {
  let source: string;
  try {
    source = fs.readFileSync(file, 'utf8');
  } catch {
    console.error(paint(`فایل پیدا نشد: ${file}`, C.red));
    console.error(paint(`file not found: ${file}`, C.red));
    return 66;
  }

  const interp = new Interpreter({
    print: (text) => console.log(text),
    input: (prompt) => inputLine(prompt),
  });
  try {
    const program = new Parser(new Lexer(source).tokenize()).parseProgram();
    interp.runProgram(program);
    return 0;
  } catch (err) {
    if (err instanceof RayanError) {
      printError(source, err);
      return err.kind === 'throw' ? 42 : 70;
    }
    console.error(err);
    return 70;
  }
}

function inputLine(prompt: string): string {
  // Synchronous line read from stdin (works for scripts and piped input).
  if (prompt) process.stdout.write(prompt);
  const buf = Buffer.alloc(4096);
  let out = '';
  while (true) {
    let n = 0;
    try {
      n = fs.readSync(process.stdin.fd, buf, 0, buf.length, null);
    } catch {
      break; // EAGAIN / no stdin available
    }
    if (!n) break; // EOF
    out += buf.toString('utf8', 0, n);
    if (out.includes('\n')) break;
  }
  return out.replace(/\r?\n$/, '');
}

// --- REPL -------------------------------------------------------------------

function balanced(source: string): boolean {
  let depth = 0;
  let inStr: string | null = null;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inStr) {
      if (ch === '\\') { i++; continue; }
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === '#' ) { // comment until end of line
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && source[i + 1] === '/') { while (i < source.length && source[i] !== '\n') i++; continue; }
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
  }
  return depth <= 0;
}

function repl(): void {
  console.log(paint(`رایان ${VERSION} — زبان برنامه‌نویسی دوزبانه`, C.cyan));
  console.log(paint(`Rayan ${VERSION} — the bilingual programming language`, C.cyan));
  console.log(paint('کمک / help for commands — خروج / exit to leave', C.gray));
  console.log('');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: paint('رایان> ', C.cyan),
  });

  const env = new Interpreter({
    print: (text) => console.log(text),
    input: (p) => { rl.question(p, () => {}); return ''; },
  });
  let buffer = '';

  rl.prompt();

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!buffer && (trimmed === 'خروج' || trimmed === 'exit' || trimmed === 'quit' || trimmed === '.exit')) {
      console.log(paint('خداحافظ! 👋', C.cyan));
      rl.close();
      return;
    }
    if (!buffer && (trimmed === 'کمک' || trimmed === 'help')) {
      console.log('دستورها / commands:');
      console.log('  خروج | exit — خروج از محیط / leave the REPL');
      console.log('  هر عبارت یا دستور رایان — any Rayan statement or expression');
      rl.prompt();
      return;
    }

    buffer += (buffer ? '\n' : '') + line;

    if (!balanced(buffer)) {
      rl.setPrompt(paint('   ...> ', C.yellow));
      rl.prompt();
      return;
    }

    const source = buffer;
    buffer = '';
    rl.setPrompt(paint('رایان> ', C.cyan));

    if (source.trim() === '') { rl.prompt(); return; }

    try {
      const program = new Parser(new Lexer(source).tokenize()).parseProgram();
      // Show the value of the last bare expression statement, like `node` does.
      let last: Value = null;
      for (const stmt of program.body) {
        last = env.runProgram({ kind: 'Program', body: [stmt], line: 1, col: 1 });
      }
      if (last !== null && last !== undefined) console.log(paint(stringify(last), C.green));
    } catch (err) {
      if (err instanceof RayanError) {
        printError(source, err);
      } else {
        console.error(err);
      }
    }
    rl.prompt();
  }).on('close', () => {
    console.log('');
    process.exit(0);
  });
}

// --- main ---------------------------------------------------------------------

function main(): void {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === 'help' || cmd === 'کمک' || cmd === '--help' || cmd === '-h') {
    console.log(`${paint('رایان', C.cyan)} — زبان برنامه‌نویسی دوزبانه فارسی/انگلیسی`);
    console.log(`${paint('Rayan', C.cyan)} — the bilingual Persian/English programming language`);
    console.log('');
    console.log('استفاده / usage:');
    console.log('  rayan run <file.ری>         اجرای فایل / run a script');
    console.log('  rayan serve [folder] [opts] وب‌سرور قالب‌های ری.html / serve templates');
    console.log('  rayan repl                  محیط تعاملی / interactive shell');
    console.log('  rayan version               شماره نسخه / version');
    return;
  }

  if (cmd === 'version' || cmd === 'نسخه' || cmd === '--version' || cmd === '-v') {
    console.log(`رایان (Rayan) v${VERSION}`);
    return;
  }

  if (cmd === 'repl' || cmd === 'محیط') {
    repl();
    return;
  }

  if (cmd === 'run' || cmd === 'اجرا') {
    const file = args[1];
    if (!file) {
      console.error(paint('فایل مشخص نشد — مثال: rayan run hello.ری', C.red));
      console.error(paint('no file given — example: rayan run hello.ری', C.red));
      process.exit(64);
    }
    if (!SUPPORTED_EXT.includes(path.extname(file))) {
      console.error(paint(`پسوند فایل باید یکی از این‌ها باشد: ${SUPPORTED_EXT.join(' / ')}`, C.yellow));
      console.error(paint(`unsupported extension — use one of: ${SUPPORTED_EXT.join(', ')}`, C.yellow));
    }
    process.exit(runFile(file));
  }

  if (cmd === 'serve' || cmd === 'سرو') {
    serve(args.slice(1));
    return;
  }

  console.error(paint(`دستور ناشناخته: ${cmd} (کمک بزن)`, C.red));
  console.error(paint(`unknown command: ${cmd} (try "help")`, C.red));
  process.exit(64);
}

/**
 * `rayan serve [folder] [--port N | -p N]` — the PHP moment of Rayan:
 * bilingual ری.html templates rendered per request by a zero-dependency
 * Node http server.
 */
function serve(args: string[]): void {
  let folder = fs.existsSync('site') ? 'site' : '.';
  let port = 3000;

  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (a === '--port' || a === '-p') {
      const n = Number(args[k + 1]);
      if (!Number.isInteger(n) || n <= 0 || n > 65535) {
        console.error(paint('پورت نامعتبر — مثال: rayan serve site --port 3000', C.red));
        console.error(paint('invalid port — example: rayan serve site --port 3000', C.red));
        process.exit(64);
      }
      port = n;
      k++;
    } else if (!a.startsWith('-')) {
      folder = a;
    }
  }

  if (!fs.existsSync(folder)) {
    console.error(paint(`پوشه پیدا نشد: ${folder} — اول یک پوشه با فایل‌های ری.html بساز`, C.red));
    console.error(paint(`folder not found: ${folder} — create a folder with ری.html templates first`, C.red));
    process.exit(66);
  }

  const server = startServer({ root: folder, port });
  void whenListening(server).then((bound) => {
    console.log(paint(`🌟 رایان سرور وب روی پورت ${bound} فعال شد`, C.cyan));
    console.log(paint(`🌟 Rayan web server listening on port ${bound}`, C.cyan));
    console.log('');
    console.log(`  ${paint('http://localhost:' + bound, C.green)}`);
    console.log(`  ریشه / root: ${path.resolve(folder)}`);
    console.log('');
    console.log(paint('توقف با Ctrl+C / stop with Ctrl+C', C.gray));
  });

  process.on('SIGINT', () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 500).unref();
  });
}

main();
