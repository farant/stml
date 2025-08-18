import { describe, test, expect } from 'bun:test';
import { parseStml } from '../src';
import { formatStml } from '../src/formatter';

describe('Formatter Capture Operator Rules', () => {
  // Parse normally (process captures into tree structure)
  // The formatter will reconstruct capture operators from metadata
  const parseOptions = {};  // No preserveCaptureOperators
  const formatOptions = {}; // STML mode by default, which preserves captures
  
  describe('Forward capture formatting', () => {
    test('single forward capture with short text on same line', () => {
      const input = '<div (>short text';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div (>short text');
    });

    test('single forward capture with long text on next line', () => {
      const input = '<div (>this is a very long text that should definitely exceed the 70 character limit and be placed on next line';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div (>\n  this is a very long text that should definitely exceed the 70 character limit and be placed on next line');
    });

    test('single forward capture with element child on next line', () => {
      const input = '<parent (><child>content</child>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<parent (>\n  <child>content</child>');
    });

    test('multiple forward capture always puts content on next line', () => {
      const input = '<div ((>text';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div ((>\n  text');
    });

    test('triple forward capture puts content on next line', () => {
      const input = '<div (((>content here';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div (((>\n  content here');
    });

    test('forward capture with attributes and short text', () => {
      // TODO: Fix tokenizer issue with attributes and capture operators
      const input = '<div id="test" (>short';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div id="test" (>short');
    });

    test('forward capture with raw content', () => {
      // Raw content with capture operators: capture happens at tokenizer level
      // The formatter doesn't preserve the capture operator syntax
      const input = '<script! (>console.log("hello");';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      // The content is captured but formatted as regular raw content
      expect(formatted).toBe('<script!>console.log("hello");</script>');
    });
  });

  describe('Backward capture formatting', () => {
    test('backward capture formatting unchanged', () => {
      const input = '<) div>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<) div>');
    });

    test('multiple backward capture', () => {
      const input = '<))) div>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<))) div>');
    });
  });

  describe('Sandwich capture formatting', () => {
    test('sandwich capture with inline text', () => {
      const input = '<= div =>some text';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<= div =>some text');
    });

    test('sandwich capture with element children', () => {
      // Multiple element children get formatted with newlines
      const input = '<= parent =><child>text</child><child>more</child>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      // Current behavior: formats with newlines (no indent since depth=0)
      expect(formatted).toBe('<= parent =>\n<child>text</child>\n<child>more</child>');
    });

    test('empty sandwich capture', () => {
      const input = '<= div =>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<= div =>');
    });
  });

  describe('Fragments with blank lines', () => {
    test('fragment gets blank lines around it', () => {
      const input = '<div>before</div><#>fragment content</#><div>after</div>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div>before</div>\n\n<#>fragment content</#>\n\n<div>after</div>');
    });

    test('fragment with id gets blank lines', () => {
      const input = '<div>before</div><#section>content</#><div>after</div>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div>before</div>\n\n<#section>content</#>\n\n<div>after</div>');
    });

    test('adjacent fragments get blank lines between them', () => {
      const input = '<#>first</#><#>second</#>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<#>first</#>\n\n<#>second</#>');
    });

    test('fragment at start of document', () => {
      const input = '<#>fragment</#><div>after</div>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<#>fragment</#>\n\n<div>after</div>');
    });
  });

  describe('Transclusions with blank lines', () => {
    test('transclusion gets blank lines around it', () => {
      const input = '<div>before</div><<.selector>><div>after</div>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<div>before</div>\n\n<<.selector>>\n\n<div>after</div>');
    });

    test('adjacent transclusions get blank lines', () => {
      const input = '<<#first>><<#second>>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<<#first>>\n\n<<#second>>');
    });

    test('transclusion between fragments', () => {
      const input = '<#>fragment</#><<selector>><#>another</#>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<#>fragment</#>\n\n<<selector>>\n\n<#>another</#>');
    });
  });

  describe('Complex nested formatting', () => {
    test('forward capture with nested forward captures', () => {
      const input = '<outer (><inner (>text';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<outer (>\n  <inner (>text');
    });

    test('document with mixed elements, fragments, and transclusions', () => {
      const input = '<header>top</header><#>fragment content</#><<.include>><footer>bottom</footer>';
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe('<header>top</header>\n\n<#>fragment content</#>\n\n<<.include>>\n\n<footer>bottom</footer>');
    });

    test('forward capture that exactly hits 70 char limit', () => {
      // The line should be exactly 70 chars: <div (> + 62 chars of text = 70
      const text = 'x'.repeat(62);
      const input = `<div (>${text}`;
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe(`<div (>${text}`);
    });

    test('forward capture that exceeds 70 char limit', () => {
      // The line should be 71 chars, so text goes to next line
      const text = 'x'.repeat(64);  // 7 + 64 = 71 chars total
      const input = `<div (>${text}`;
      const doc = parseStml(input, parseOptions);
      const formatted = formatStml(doc, formatOptions);
      expect(formatted).toBe(`<div (>\n  ${text}`);
    });
  });
});