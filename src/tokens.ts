/**
 * Rayan (رایان) — Token definitions.
 * Every token carries its source position so error messages can point
 * at the exact character that went wrong.
 */

export enum TokenType {
  Number,
  String,
  Identifier,
  Keyword,
  EOF,

  // Arithmetic
  Plus,
  Minus,
  Star,
  Slash,
  Percent,
  Power,

  // Assignment
  Assign,
  PlusAssign,
  MinusAssign,
  StarAssign,
  SlashAssign,
  PercentAssign,

  // Comparison
  Equals,
  NotEquals,
  Less,
  LessEq,
  Greater,
  GreaterEq,

  // Logical (symbolic)
  Not,
  And,
  Or,

  // Delimiters
  LParen,
  RParen,
  LBrace,
  RBrace,
  LBracket,
  RBracket,
  Comma,
  Dot,
  Colon,
}

export type StringPart =
  | { t: 's'; v: string }   // cooked literal text
  | { t: 'c'; v: string }   // raw source of an interpolation expression `${...}`

export interface Token {
  type: TokenType;
  /** Raw lexeme exactly as written in the source. */
  lexeme: string;
  /** Canonical keyword name (english) when type === Keyword. */
  keyword?: string;
  /** Numeric value for Number tokens. */
  number?: number;
  /** Cooked parts for String tokens. */
  parts?: StringPart[];
  /** True when the string contains `${...}` interpolation. */
  interp?: boolean;
  line: number;
  col: number;
}
