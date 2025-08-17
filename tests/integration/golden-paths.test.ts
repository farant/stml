/**
 * Golden Path Integration Tests
 * Capture exact current behavior before refactoring
 * "Reality-contact-through-testing-continuous!" - Practicum Valoris
 */

import { describe, test, expect } from 'bun:test';
import { S, parseStml, formatStml, formatXml } from '../../src';
import * as fs from 'fs';
import * as path from 'path';

describe('Golden Path Integration Tests', () => {
  
  describe('Round-trip Fidelity', () => {
    test('parse → format → parse should be identical', () => {
      const input = `<doc>
  <section labels="important">
    <h1>Title</h1>
    <p>Content with <em>emphasis</em></p>
  </section>
</doc>`;
      
      const doc1 = parseStml(input);
      const formatted = formatStml(doc1);
      const doc2 = parseStml(formatted);
      
      // Should have identical structure (remove parent refs to avoid cycles)
      const clean = (doc: any) => JSON.stringify(doc, (key, val) => 
        key === 'parent' ? undefined : val
      );
      expect(clean(doc2)).toBe(clean(doc1));
    });

    test('complex document with all features round-trips', () => {
      const complex = `<root>
  <#header>Fragment Header</#>
  <div (>Forward capture content
  <) back>Backward capture
  <= sandwich =>Middle content
  <raw!>Literal content</raw>
  <<#header>>
</root>`;
      
      const doc = parseStml(complex, { preserveCaptureOperators: true });
      const formatted = formatStml(doc);
      
      // Store snapshot for comparison
      expect(formatted).toMatchSnapshot();
    });
  });

  describe('Mixed Feature Chaos', () => {
    test('capture operators inside fragments with transclusion', () => {
      const chaos = `<doc>
  <#section>
    <div (>Captured in fragment
  </#>
  <article>
    <<#section>>
    <= wrap =>Content
  </article>
</doc>`;
      
      const doc = S(chaos);
      
      // This should work without errors
      expect(() => doc.format()).not.toThrow();
      
      // Should find the fragment
      expect(doc.find('#section').length).toBe(1);
      
      // Should handle transclusion
      expect(doc.find('article').text()).toContain('Captured in fragment');
    });

    test('nested captures in multiple fragments', () => {
      const nested = `<root>
  <#frag1>
    <outer (>
      <#frag2>
        <inner (>Deep content
      </#>
  </#>
</root>`;
      
      const doc = parseStml(nested, { preserveCaptureOperators: true });
      const formatted = formatStml(doc);
      
      // Should preserve structure
      expect(formatted).toContain('<#frag1>');
      expect(formatted).toContain('<#frag2>');
      expect(formatted).toContain('<outer (>');
      expect(formatted).toContain('<inner (>');
    });
  });

  describe('Edge Cases That Reveal Constraints', () => {
    test('capture operator in attribute value should not parse', () => {
      const edgeCase = '<div title="Use (> for capture">Content</div>';
      
      const doc = S(edgeCase);
      expect(doc.find('div').attr('title')).toBe('Use (> for capture');
    });

    test('whitespace preservation exact', () => {
      // <pre!> preserves exact whitespace
      const whitespaceRaw = `<pre!>
  Line 1
    Line 2 with indent
      Line 3 more indent
</pre>`;
      
      const docRaw = S(whitespaceRaw);
      const textRaw = docRaw.find('pre').text();
      
      // Should preserve exact whitespace with ! suffix
      expect(textRaw).toBe('\n  Line 1\n    Line 2 with indent\n      Line 3 more indent\n');
      
      // <pre> without ! uses smart trimming
      const whitespace = `<pre>
  Line 1
    Line 2 with indent
      Line 3 more indent
</pre>`;
      
      const doc = S(whitespace);
      const text = doc.find('pre').text();
      
      // Should apply smart trimming (dedent to minimum indentation)
      expect(text).toBe('Line 1\n  Line 2 with indent\n    Line 3 more indent');
    });

    test('empty capture operators', () => {
      const empty = '<div (>';
      
      const doc = parseStml(empty, { preserveCaptureOperators: true });
      const formatted = formatStml(doc);
      
      // Should handle gracefully
      expect(formatted).toBe('<div (>');
    });
  });

  describe('Performance Baselines', () => {
    test('format 1000 nodes under 100ms', () => {
      // Generate large document
      let stml = '<root>';
      for (let i = 0; i < 1000; i++) {
        stml += `<div id="node-${i}">Content ${i}</div>`;
      }
      stml += '</root>';
      
      const doc = S(stml);
      
      const start = performance.now();
      const formatted = doc.format();
      const duration = performance.now() - start;
      
      expect(duration).toBeLessThan(100);
      expect(formatted).toContain('node-999');
    });

    test('deeply nested structure performance', () => {
      // Generate deeply nested document
      let stml = '';
      let closing = '';
      for (let i = 0; i < 100; i++) {
        stml += `<div level="${i}">`;
        closing = '</div>' + closing;
      }
      stml += 'Deep content' + closing;
      
      const doc = S(stml);
      
      const start = performance.now();
      const formatted = doc.format();
      const duration = performance.now() - start;
      
      expect(duration).toBeLessThan(50);
    });
  });

  describe('Format Output Consistency', () => {
    test('STML format snapshot', () => {
      const doc = S('<root><child attr="value">Text</child></root>');
      expect(doc.format()).toMatchSnapshot();
    });

    test('XML format snapshot', () => {
      const doc = S('<root><child attr="value">Text</child></root>');
      expect(doc.formatXml()).toMatchSnapshot();
    });

    test('format with options snapshot', () => {
      const doc = S('<root><child>Text</child></root>');
      expect(doc.format({ indent: '    ' })).toMatchSnapshot();
    });
  });
});