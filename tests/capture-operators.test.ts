import { describe, test, expect } from 'bun:test';
import { parseStml, S } from '../src';

describe('Capture Operators', () => {
  describe('Forward Capture', () => {
    test('basic single node capture', () => {
      const stml = `<div (><span>hello</span>`;
      // Parse and format as XML for clean output
      const { parseStml, formatXml } = require('../src');
      const doc = parseStml(stml);
      const html = formatXml(doc);
      expect(html).toBe(`<div>\n  <span>hello</span>\n</div>`);
    });

    test('single text node capture', () => {
      const stml = `<div (>hello world`;
      const doc = S(stml);
      const html = doc.formatXml();
      expect(html).toBe(`<div>hello world</div>`);
    });

    test('text node continues across lines until tag', () => {
      const stml = `<div (>This text continues
across multiple lines
until a tag appears
<span>next sibling</span>`;
      const doc = S(stml);
      const div = doc.find('div').first();
      const span = doc.find('span').first();
      
      expect(div?.text()).toContain('This text continues');
      expect(div?.text()).toContain('across multiple lines');
      expect(div?.text()).toContain('until a tag appears');
      expect(div?.children().length).toBe(1); // Only text node
      expect(span?.parent()?.tagName()).not.toBe('div'); // Span is not child of div
    });

    test('empty capture with immediate tag', () => {
      const stml = `<div (>
<span>captured</span>`;
      const doc = S(stml);
      // Parse and check structure, not formatted output
      const div = doc.find('div').first();
      const span = doc.find('span').first();
      
      // The span should be a child of div due to forward capture
      expect(div?.find('span').length).toBe(1);
      expect(span?.parent()?.tagName()).toBe('div');
      expect(span?.text()).toBe('captured');
    });

    test('multiple parentheses capture multiple nodes', () => {
      const stml = `<div (((>
<a>first</a>
<b>second</b>
<c>third</c>
<d>fourth</d>`;
      const doc = S(stml);
      const div = doc.find('div').first();
      
      expect(div?.find('a').length).toBe(1);
      expect(div?.find('b').length).toBe(1);
      expect(div?.find('c').length).toBe(1);
      expect(div?.find('d').length).toBe(0); // Fourth not captured
    });

    test('mixed text and element nodes with double capture', () => {
      const stml = `<div ((>Hello <em>world</em> and more`;
      const doc = S(stml);
      const div = doc.find('div').first();
      
      expect(div?.html()).toContain('Hello');
      expect(div?.html()).toContain('<em>world</em>');
      expect(div?.html()).not.toContain('and more');
    });

    test('comments are transparent (not counted as nodes)', () => {
      const stml = `<div ((>
<!-- this comment ignored -->
<a>first</a>
<!-- also ignored -->
<b>second</b>
<c>third</c>`;
      const doc = S(stml);
      const div = doc.find('div').first();
      
      expect(div?.find('a').length).toBe(1);
      expect(div?.find('b').length).toBe(1);
      expect(div?.find('c').length).toBe(0); // Third not captured (2 parens = 2 nodes)
    });

    test('self-closing tag capture', () => {
      const stml = `<wrapper (><img/>`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('img').length).toBe(1);
    });

    test('nested forward captures', () => {
      const stml = `<outer ((>
<inner (>deep text
<span>sibling</span>`;
      const doc = S(stml);
      const outer = doc.find('outer').first();
      const inner = outer?.find('inner').first();
      
      expect(inner?.text()).toContain('deep text');
      // With capture-then-process: inner captures "deep text" first,
      // then outer captures the processed inner (with its child) and span
      expect(outer?.find('span').length).toBe(1);
      // Inner should be inside outer
      expect(outer?.find('inner').length).toBe(1);
    });

    test('not enough nodes for multiple capture', () => {
      const stml = `<div (((>
<only>one element here</only>`;
      const doc = S(stml);
      const div = doc.find('div').first();
      
      expect(div?.find('only').length).toBe(1);
    });
  });

  describe('Backward Capture', () => {
    test('basic backward capture', () => {
      const stml = `<a>before</a> <) wrapper >`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('a').length).toBe(1);
    });

    test('backward capture with no previous sibling', () => {
      const stml = `<) wrapper >`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper).toBeDefined();
      expect(wrapper?.children().length).toBe(0);
    });

    test('multiple parens backward capture', () => {
      const stml = `<a>1</a> <b>2</b> <c>3</c> <)) wrapper >`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('b').length).toBe(1);
      expect(wrapper?.find('c').length).toBe(1);
      expect(wrapper?.find('a').length).toBe(0); // Not captured
    });

    test('backward capture of text node', () => {
      const stml = `some text content <) wrapper >`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.text()).toContain('some text content');
    });

    test('backward capture of multiline text', () => {
      const stml = `This text spans
multiple lines
<) wrapper >`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.text()).toContain('This text spans');
      expect(wrapper?.text()).toContain('multiple lines');
    });

    test('chained backward captures', () => {
      const stml = `<a>1</a> <) wrap1 > <b>2</b> <) wrap2 >`;
      const doc = S(stml);
      
      expect(doc.find('wrap1').find('a').length).toBe(1);
      expect(doc.find('wrap2').find('b').length).toBe(1);
    });

    test('not enough siblings for multiple backward capture', () => {
      const stml = `<a>only one</a> <))) wrapper >`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('a').length).toBe(1);
    });
  });

  describe('Sandwich Capture', () => {
    test('basic sandwich capture with both siblings', () => {
      const stml = `<a>before</a> <= wrapper => <b>after</b>`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('a').length).toBe(1);
      expect(wrapper?.find('b').length).toBe(1);
    });

    test('sandwich with only next sibling', () => {
      const stml = `<= wrapper => <b>after</b>`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('b').length).toBe(1);
    });

    test('sandwich with only previous sibling', () => {
      const stml = `<a>before</a> <= wrapper =>`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('a').length).toBe(1);
    });

    test('sandwich with text nodes', () => {
      const stml = `text before <= wrapper => text after`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.text()).toContain('text before');
      expect(wrapper?.text()).toContain('text after');
    });

    test('chained sandwiches (left-to-right evaluation)', () => {
      const stml = `<a>1</a> <= first => <b>2</b> <= second => <c>3</c>`;
      const doc = S(stml);
      const first = doc.find('first').first();
      const second = doc.find('second').first();
      
      expect(first?.find('a').length).toBe(1);
      expect(first?.find('b').length).toBe(1);
      expect(second?.find('first').length).toBe(1);
      expect(second?.find('c').length).toBe(1);
    });

    test('empty sandwich (no siblings)', () => {
      const stml = `<= wrapper =>`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper).toBeDefined();
      expect(wrapper?.children().length).toBe(0);
    });

    test('sandwich with whitespace ignored', () => {
      const stml = `<a>before</a>
<= wrapper =>
<b>after</b>`;
      const doc = S(stml);
      const wrapper = doc.find('wrapper').first();
      
      expect(wrapper?.find('a').length).toBe(1);
      expect(wrapper?.find('b').length).toBe(1);
    });
  });

  describe('Invalid Syntax', () => {
    test('forward capture tags should not have closing tags', () => {
      // This should throw an error because forward capture tags don't have closing tags
      const stml = `<outer ((>
  <inner (>This text gets captured by inner
  <span>This span gets captured by outer</span>
</outer>`;
      
      // The </outer> closing tag is invalid - capture operators don't have closing tags
      expect(() => S(stml)).toThrow();
    });

    test('backward capture tags should not have closing tags', () => {
      const stml = `<span>content</span>
<) wrapper >
</wrapper>`;
      
      // The </wrapper> closing tag is invalid - backward capture operators don't have closing tags
      expect(() => S(stml)).toThrow();
    });

    test('sandwich capture tags should not have closing tags', () => {
      const stml = `<a>before</a>
<= middle =>
<b>after</b>
</middle>`;
      
      // The </middle> closing tag is invalid - sandwich capture operators don't have closing tags
      expect(() => S(stml)).toThrow();
    });
  });

  describe('Mixed Operators', () => {
    test('forward and backward operators pointing at each other', () => {
      const stml = `<forward (> <) backward >`;
      const doc = S(stml);
      const forward = doc.find('forward').first();
      const backward = forward?.find('backward').first();
      
      expect(backward).toBeDefined();
      expect(backward?.children().length).toBe(0);
    });

    test('backward pointing at forward', () => {
      const stml = `<) backward > <forward (>`;
      const doc = S(stml);
      
      expect(doc.find('backward').length).toBe(1);
      expect(doc.find('forward').length).toBe(1);
      expect(doc.find('backward').find('forward').length).toBe(0);
    });

    test('multiple operators in sequence', () => {
      const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;
      const doc = S(stml);
      const middle = doc.find('middle').first();
      
      expect(middle?.find('forward').length).toBe(1);
      expect(middle?.find('c').length).toBe(1);
    });

    test('forward capturing multiple backward operators', () => {
      const stml = `<forward ((> <) back1 > <) back2 >`;
      const doc = S(stml);
      const forward = doc.find('forward').first();
      
      expect(forward?.find('back1').length).toBe(1);
      expect(forward?.find('back2').length).toBe(1);
    });
  });

  describe('Bang tags with capture operators', () => {
    test('bang tag with forward capture now captures lines', () => {
      const stml = `<code! (>some content`;
      const doc = S(stml);
      const code = doc.find('code').first();
      expect(code?.isRawContent).toBe(true);
      expect(code?.text()).toBe('some content');
    });

    test('inline bang tags work without capture', () => {
      // Forward capture only captures the next sibling node
      // The text "Check if" up to the code tag is one text node
      // Note: raw content tags close with </tagName> not </tagName!>
      const stml = `<p (>Check if <code!>x < 5</code> is true`;
      const doc = S(stml);
      const p = doc.find('p').first();
      
      // The p tag captures only "Check if " (the text before the inline tag)
      expect(p?.text()).toBe('Check if ');
      // The code tag should exist as a sibling
      expect(doc.find('code').text()).toBe('x < 5');
      // And "is true" would be another text sibling
    });
  });
});