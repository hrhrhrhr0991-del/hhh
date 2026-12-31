/**
 * Rayan AST — every node keeps its source position for great error messages.
 */

import { Token } from './tokens';

export type Node =
  | Program
  | FnDecl
  | Param
  | IfStmt
  | WhileStmt
  | ForStmt
  | ReturnStmt
  | BreakStmt
  | ContinueStmt
  | ThrowStmt
  | TryStmt
  | Block
  | ExprStmt
  | HtmlChunk
  | EchoHtml
  | AssignExpr
  | BinaryExpr
  | LogicalExpr
  | UnaryExpr
  | CallExpr
  | IndexExpr
  | MemberExpr
  | IdentExpr
  | NumLit
  | StrLit
  | InterpStr
  | BoolLit
  | NullLit
  | ListLit
  | DictLit
  | Pair;

export interface Span {
  line: number;
  col: number;
}

export interface Program extends Span { kind: 'Program'; body: Node[]; }
export interface FnDecl extends Span { kind: 'FnDecl'; name: string; params: Param[]; body: Block; }
export interface Param extends Span { kind: 'Param'; name: string; def?: Node; }
export interface IfStmt extends Span { kind: 'IfStmt'; cond: Node; then: Block; else?: Node; }
export interface WhileStmt extends Span { kind: 'WhileStmt'; cond: Node; body: Block; }
export interface ForStmt extends Span { kind: 'ForStmt'; name: string; iter: Node; body: Block; }
export interface ReturnStmt extends Span { kind: 'ReturnStmt'; value?: Node; }
export interface BreakStmt extends Span { kind: 'BreakStmt'; }
export interface ContinueStmt extends Span { kind: 'ContinueStmt'; }
export interface ThrowStmt extends Span { kind: 'ThrowStmt'; expr: Node; }
export interface TryStmt extends Span { kind: 'TryStmt'; body: Block; param?: string; catchBody?: Block; }
export interface Block extends Span { kind: 'Block'; body: Node[]; }
export interface ExprStmt extends Span { kind: 'ExprStmt'; expr: Node; }

// --- template nodes (only produced by the ری.html template engine) ---------

/** A run of literal HTML between code blocks — emitted verbatim. */
export interface HtmlChunk extends Span { kind: 'HtmlChunk'; text: string; }
/** `<?ری= expr ?>` — evaluates expr and emits it HTML-escaped. */
export interface EchoHtml extends Span { kind: 'EchoHtml'; value: Node; }

export type AssignOp = '=' | '+=' | '-=' | '*=' | '/=' | '%=';
export interface AssignExpr extends Span { kind: 'AssignExpr'; op: AssignOp; target: Node; value: Node; }

export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '**' | '==' | '!=' | '<' | '<=' | '>' | '>=';
export interface BinaryExpr extends Span { kind: 'BinaryExpr'; op: BinaryOp; left: Node; right: Node; }
export interface LogicalExpr extends Span { kind: 'LogicalExpr'; op: 'and' | 'or'; left: Node; right: Node; }
export interface UnaryExpr extends Span { kind: 'UnaryExpr'; op: '-' | 'not'; operand: Node; }
export interface CallExpr extends Span { kind: 'CallExpr'; callee: Node; args: Node[]; }
export interface IndexExpr extends Span { kind: 'IndexExpr'; obj: Node; index: Node; }
export interface MemberExpr extends Span { kind: 'MemberExpr'; obj: Node; name: string; }
export interface IdentExpr extends Span { kind: 'IdentExpr'; name: string; }

export interface NumLit extends Span { kind: 'NumLit'; value: number; }
export interface StrLit extends Span { kind: 'StrLit'; value: string; }
/** Double-quoted string with `${...}` pieces: literal strings and parsed expressions. */
export interface InterpStr extends Span { kind: 'InterpStr'; parts: Array<string | Node>; }
export interface BoolLit extends Span { kind: 'BoolLit'; value: boolean; }
export interface NullLit extends Span { kind: 'NullLit'; }
export interface ListLit extends Span { kind: 'ListLit'; items: Node[]; }
export interface Pair extends Span { kind: 'Pair'; key: string; value: Node; }
export interface DictLit extends Span { kind: 'DictLit'; pairs: Pair[]; }

/** Small helper for tests and tooling. */
export function spanOf(token: Token): Span {
  return { line: token.line, col: token.col };
}
