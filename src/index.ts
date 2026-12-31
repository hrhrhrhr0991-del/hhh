/**
 * Rayan (رایان) — public API.
 *
 * Programmatic usage:
 *   import { run } from 'rayan-lang';
 *   const result = run('چاپ("سلام ${نام}")', { print: console.log });
 */

export { Lexer } from './lexer';
export { Parser } from './parser';
import { Interpreter } from './interpreter';
export { Interpreter } from './interpreter';
export { parseTemplate, renderTemplate } from './template';
export { startServer, whenListening } from './server';
export { KEYWORDS, lookupKeyword, normalizeWord } from './keywords';
export { RayanError, formatError } from './errors';
export { Token, TokenType, StringPart } from './tokens';
export * from './ast';
export {
  Value, RayDict, RayFunction, NativeFunction, Env,
  stringify, truthy, deepEqual, typeName,
} from './values';
export { makeBuiltins } from './builtins';

export interface RunOptions {
  print?: (text: string) => void;
  input?: ((prompt: string) => string) | null;
}

export interface RunResult {
  value: import('./values').Value;
  output: string[];
  error?: import('./errors').RayanError;
  prettyError?: string;
}

/** One-shot helper: parse + execute, never throws (errors come back in the result). */
export function run(source: string, options: RunOptions = {}): RunResult {
  return Interpreter.run(source, options);
}
