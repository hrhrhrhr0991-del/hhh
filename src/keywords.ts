/**
 * Bilingual keyword table — the heart of Rayan's Persian/English duality.
 *
 * Keyword matching normalizes away ZWNJ (U+200C), so `تاوقندی‌که` and
 * `تاوقندیکه` are the same word. Persian is the primary spelling; English
 * canonical names are used internally.
 */

export const KEYWORDS: Record<string, string> = {
  // Persian — primary
  'تابع': 'fn',
  'برگرد': 'return',
  'اگر': 'if',
  'وگرنه': 'else',
  'والا': 'else',
  'تاوقندیکه': 'while',
  'تاوقندی': 'while',
  'برای': 'for',
  'هر': 'each',
  'در': 'in',
  'شکن': 'break',
  'ادامه': 'continue',
  'درست': 'true',
  'نادرست': 'false',
  'هیچ': 'null',
  'و': 'and',
  'یا': 'or',
  'نه': 'not',
  'تلاش': 'try',
  'بگیر': 'catch',
  'پرتاب': 'throw',
  'بگذار': 'let',

  // English aliases
  'fn': 'fn',
  'function': 'fn',
  'return': 'return',
  'if': 'if',
  'else': 'else',
  'elif': 'else',
  'while': 'while',
  'for': 'for',
  'each': 'each',
  'in': 'in',
  'break': 'break',
  'continue': 'continue',
  'true': 'true',
  'false': 'false',
  'null': 'null',
  'and': 'and',
  'or': 'or',
  'not': 'not',
  'try': 'try',
  'catch': 'catch',
  'throw': 'throw',
  'let': 'let',
};

/** Removes ZWNJ so half-space keyword spellings match. */
export function normalizeWord(word: string): string {
  return word.replace(/\u200C/g, '');
}

/** Returns the canonical keyword name, or undefined if not a keyword. */
export function lookupKeyword(word: string): string | undefined {
  return KEYWORDS[normalizeWord(word)];
}
