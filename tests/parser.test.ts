import { describe, it, expect } from 'vitest';
import { Parser } from '../src/parser';

describe('parser', () => {
  it('respects operator precedence', () => {
    // 1 + 2 * 3 ** 2  =>  + (1, * (2, ** (3, 2)))
    const p = Parser.parse('1 + 2 * 3 ** 2');
    const stmt = p.body[0] as any;
    expect(stmt.expr.kind).toBe('BinaryExpr');
    expect(stmt.expr.op).toBe('+');
    expect(stmt.expr.right.op).toBe('*');
    expect(stmt.expr.right.right.op).toBe('**');
  });

  it('parses persian operators as logical words', () => {
    const p = Parser.parse('اگر a و b یا نه c { }');
    const stmt = p.body[0] as any;
    expect(stmt.cond.kind).toBe('LogicalExpr');
    expect(stmt.cond.op).toBe('or');
    expect(stmt.cond.left.op).toBe('and');
    expect(stmt.cond.right.kind).toBe('UnaryExpr');
    expect(stmt.cond.right.op).toBe('not');
  });

  it('parses function declarations with defaults', () => {
    const p = Parser.parse('تابع سلام(نام, پارامتر2 = "دوست") { برگرد 1 }');
    const fn = p.body[0] as any;
    expect(fn.kind).toBe('FnDecl');
    expect(fn.name).toBe('سلام');
    expect(fn.params.length).toBe(2);
    expect(fn.params[1].def).toBeDefined();
  });

  it('parses for-in with optional هر/each', () => {
    const a = Parser.parse('برای هر عدد در اعداد { }').body[0] as any;
    const b = Parser.parse('for x in items { }').body[0] as any;
    expect(a.name).toBe('عدد');
    expect(b.name).toBe('x');
  });

  it('parses dict literals in value position', () => {
    const p = Parser.parse('d = {"نام": "علی", سن: 12}');
    const stmt = p.body[0] as any;
    expect(stmt.expr.value.kind).toBe('DictLit');
    expect(stmt.expr.value.pairs.length).toBe(2);
    expect(stmt.expr.value.pairs[0].key).toBe('نام');
    expect(stmt.expr.value.pairs[1].key).toBe('سن');
  });

  it('splits interpolated strings into literal and expression parts', () => {
    const p = Parser.parse('s = "جمع: ${a + b}"');
    const stmt = p.body[0] as any;
    expect(stmt.expr.value.kind).toBe('InterpStr');
    expect(stmt.expr.value.parts.filter((x: any) => typeof x !== 'string').length).toBe(1);
  });

  it('parses try/catch with an error parameter', () => {
    const p = Parser.parse('تلاش { پرتاب "بووو" } بگیر (خطا) { چاپ(خطا) }');
    expect((p.body[0] as any).kind).toBe('TryStmt');
    expect((p.body[0] as any).param).toBe('خطا');
  });

  it('parses index and member chains', () => {
    const p = Parser.parse('x = d["الف"].قیمت[0]');
    const stmt = p.body[0] as any;
    expect(stmt.expr.value.kind).toBe('IndexExpr');
    expect(stmt.expr.value.obj.kind).toBe('MemberExpr');
  });

  it('rejects assignment to non-variables', () => {
    expect(() => Parser.parse('1 = 2')).toThrow(/سمت چپ انتساب|left side of assignment/);
  });

  it('reports unclosed blocks with position', () => {
    expect(() => Parser.parse('اگر x > 1 { چاپ(1)')).toThrow(/بلوک|"\}"/);
  });
});
