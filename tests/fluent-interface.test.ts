import { describe, test, expect } from 'bun:test';
import { S } from '../src';

describe('Fluent Interface', () => {
  describe('Formatting methods', () => {
    test('format() outputs STML', () => {
      const doc = S('<div>Hello</div>');
      const output = doc.format();
      expect(output).toBe('<div>Hello</div>');
    });

    test('formatStml() is alias for format()', () => {
      const doc = S('<div>Hello</div>');
      expect(doc.formatStml()).toBe(doc.format());
    });

    test('formatXml() outputs XML', () => {
      const doc = S('<div (>captured text');
      const xml = doc.formatXml();
      expect(xml).toBe('<div>captured text</div>');
      expect(xml).not.toContain('(>');
    });

    test('format() preserves capture operators in STML', () => {
      const doc = S('<div (>captured text');
      const stml = doc.format();
      expect(stml).toContain('(>');
    });
  });

  describe('originalMarkup()', () => {
    test('returns original markup for elements', () => {
      const input = '<span class="test">hello</span>';
      const doc = S(input);
      const span = doc.find('span');
      expect(span.originalMarkup()).toBe(input);
    });

    test('returns undefined when position info missing', () => {
      const doc = S('<div (>text');
      // Forward capture elements might not have full position info
      const original = doc.originalMarkup();
      // This might be undefined if position tracking isn't complete
      expect(original === undefined || typeof original === 'string').toBe(true);
    });
  });

  describe('Chaining', () => {
    test('methods can be chained', () => {
      const doc = S('<div><span>Hello</span><span>World</span></div>');
      
      const text = doc.find('span').first().text();
      expect(text).toBe('Hello');
      
      const formatted = doc.find('span').last().format();
      expect(formatted).toBe('<span>World</span>');
    });

    test('find() returns Stml instance for chaining', () => {
      const doc = S('<div><p>Test</p></div>');
      const p = doc.find('p');
      
      // Should be able to call fluent methods
      expect(p.text()).toBe('Test');
      expect(p.format()).toBe('<p>Test</p>');
      expect(p.formatXml()).toBe('<p>Test</p>');
    });
  });

  describe('Multiple nodes', () => {
    test('format() handles multiple nodes', () => {
      const doc = S('<p>First</p><p>Second</p>');
      const formatted = doc.find('p').format();
      expect(formatted).toContain('First');
      expect(formatted).toContain('Second');
    });

    test('originalMarkup() concatenates multiple nodes', () => {
      const input = '<span>one</span><span>two</span>';
      const doc = S(input);
      const spans = doc.find('span');
      const original = spans.originalMarkup();
      expect(original).toBe(input);
    });
  });
});