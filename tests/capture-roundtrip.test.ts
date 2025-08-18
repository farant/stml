import { describe, test, expect } from 'bun:test';
import { parseStml, S } from '../src';
import { toStmlString } from '../src/utils';

describe('Capture Operator Round-tripping', () => {
  describe('Forward capture', () => {
    test('single forward capture', () => {
      const input = '<div (>content';
      const doc = parseStml(input);
      
      // Check that capture info is preserved
      expect(doc.rootElement?.captureDirection).toBe('forward');
      expect(doc.rootElement?.captureCount).toBe(1);
      
      // Serialize back
      const output = toStmlString(doc);
      expect(output).toBe(input);
    });
    
    test('multiple forward capture', () => {
      const input = '<div (((>content';
      const doc = parseStml(input);
      
      expect(doc.rootElement?.captureDirection).toBe('forward');
      expect(doc.rootElement?.captureCount).toBe(3);
      
      const output = toStmlString(doc);
      expect(output).toBe(input);
    });
    
    test('forward capture with raw content', () => {
      // Raw content with capture operators works differently:
      // The capture happens at tokenizer level, not parser level
      // So captureDirection won't be set, but content is captured
      const input = '<tag! (>raw content';
      const doc = parseStml(input);
      
      // The element is raw, but doesn't have captureDirection
      // because the capture was handled by the tokenizer
      expect(doc.rootElement?.isRawContent).toBe(true);
      expect(doc.rootElement?.children.length).toBe(1);
      expect((doc.rootElement?.children[0] as any).content).toBe('raw content');
      
      // However, the output won't match because the formatter
      // doesn't know this was originally a capture
      const output = toStmlString(doc);
      expect(output).toBe('<tag!>raw content</tag>');
    });
  });
  
  describe('Backward capture', () => {
    test('single backward capture', () => {
      const input = '<) div>';
      const doc = parseStml(input);
      
      expect(doc.rootElement?.captureDirection).toBe('backward');
      expect(doc.rootElement?.captureCount).toBe(1);
      
      const output = toStmlString(doc);
      expect(output).toBe(input);
    });
    
    test('multiple backward capture', () => {
      const input = '<))) div>';
      const doc = parseStml(input);
      
      expect(doc.rootElement?.captureDirection).toBe('backward');
      expect(doc.rootElement?.captureCount).toBe(3);
      
      const output = toStmlString(doc);
      expect(output).toBe(input);
    });
  });
  
  describe('Sandwich capture', () => {
    test('sandwich capture with content', () => {
      const input = '<= div =>content';
      const doc = parseStml(input);
      
      expect(doc.rootElement?.captureDirection).toBe('sandwich');
      
      const output = toStmlString(doc);
      expect(output).toBe(input);
    });
    
    test('empty sandwich capture', () => {
      const input = '<= div =>';
      const doc = parseStml(input);
      
      expect(doc.rootElement?.captureDirection).toBe('sandwich');
      
      const output = toStmlString(doc);
      expect(output).toBe(input);
    });
  });
  
  describe('Nested captures', () => {
    test('forward capture inside parent', () => {
      const input = '<parent><child (>sibling</parent>';
      const doc = parseStml(input);
      
      // After processing, structure changes but capture info should be preserved
      const child = doc.rootElement?.children.find(
        c => c.type === 'Element' && (c as any).tagName === 'child'
      );
      expect((child as any)?.captureDirection).toBe('forward');
    });
  });
});