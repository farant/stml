import { describe, test, expect } from 'bun:test';
import { parseStml, formatStml, formatXml, prettyPrint, StmlFormatter } from '../src';
import type { FormatOptions } from '../src';

describe('STML Formatter', () => {
  describe('Basic formatting', () => {
    test('should format simple element with indentation', () => {
      const stml = '<root><child>text</child></root>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<root>
  <child>text</child>
</root>`
      );
    });

    test('should format nested elements', () => {
      const stml = '<root><parent><child>text</child></parent></root>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<root>
  <parent>
    <child>text</child>
  </parent>
</root>`
      );
    });

    test('should format self-closing tags', () => {
      const stml = '<root><empty/><another /></root>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<root>
  <empty />
  <another />
</root>`
      );
    });

    test('should handle compact self-closing option', () => {
      const stml = '<root><empty/></root>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc, { compactSelfClosing: true });
      expect(formatted).toBe(
`<root>
  <empty/>
</root>`
      );
    });
  });

  describe('Attribute formatting', () => {
    test('should format attributes inline by default', () => {
      const stml = '<element id="test" class="foo bar" data-value="123">text</element>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe('<element id="test" class="foo bar" data-value="123">text</element>');
    });

    test('should sort attributes when requested', () => {
      const stml = '<element zebra="z" alpha="a" beta="b">text</element>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc, { sortAttributes: true });
      expect(formatted).toBe('<element alpha="a" beta="b" zebra="z">text</element>');
    });

    test('should split attributes across lines when many', () => {
      const stml = '<element a="1" b="2" c="3" d="4" e="5">text</element>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc, { indentAttributes: true });
      expect(formatted).toBe(
`<element
    a="1"
    b="2"
    c="3"
    d="4"
    e="5">text</element>`
      );
    });

    test('should format boolean attributes in STML', () => {
      const stml = '<button disabled selected>Click</button>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe('<button disabled selected>Click</button>');
    });

    test('should expand boolean attributes in XML', () => {
      const stml = '<button disabled selected>Click</button>';
      const doc = parseStml(stml);
      
      const formatted = formatXml(doc);
      expect(formatted).toBe('<button disabled="true" selected="true">Click</button>');
    });
  });

  describe('Fragment formatting', () => {
    test('should format anonymous fragments in STML', () => {
      const stml = '<#><item>One</item><item>Two</item></#>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<#>
  <item>One</item>
  <item>Two</item>
</#>`
      );
    });

    test('should format named fragments in STML', () => {
      const stml = '<#section labels="main"><content>Text</content></#>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<#section labels="main">
  <content>Text</content>
</#>`
      );
    });

    test('should convert fragments to XML format', () => {
      const stml = '<#section><content>Text</content></#>';
      const doc = parseStml(stml);
      
      const formatted = formatXml(doc);
      expect(formatted).toBe(
`<stml:fragment id="section">
  <content>Text</content>
</stml:fragment>`
      );
    });

    test('should handle self-closing fragments', () => {
      const stml = '<#placeholder/>';
      const doc = parseStml(stml);
      
      const stmlFormatted = formatStml(doc);
      expect(stmlFormatted).toBe('<#placeholder />');
      
      const xmlFormatted = formatXml(doc);
      expect(xmlFormatted).toBe('<stml:fragment id="placeholder" />');
    });
  });

  describe('Raw content formatting', () => {
    test('should preserve raw content in STML', () => {
      const stml = '<code!>if (x < 10) { return true; }</code>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe('<code!>if (x < 10) { return true; }</code>');
    });

    test('should convert raw content to CDATA in XML', () => {
      const stml = '<code!>if (x < 10) { return true; }</code>';
      const doc = parseStml(stml);
      
      const formatted = formatXml(doc);
      expect(formatted).toBe('<code><![CDATA[if (x < 10) { return true; }]]></code>');
    });

    test('should handle multiline raw content', () => {
      const stml = `<code!>
function test() {
  return true;
}
</code>`;
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toContain('function test()');
      expect(formatted).toContain('  return true;');
    });
  });

  describe('Comment formatting', () => {
    test('should format single-line comments', () => {
      const stml = '<root><!-- comment --><child/></root>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<root>
  <!-- comment -->
  <child />
</root>`
      );
    });

    test('should preserve multi-line comments', () => {
      const stml = `<root><!--
  Multi-line
  comment
--><child/></root>`;
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toContain('<!--');
      expect(formatted).toContain('Multi-line');
      expect(formatted).toContain('comment');
      expect(formatted).toContain('-->');
    });
  });

  describe('Processing instructions and DOCTYPE', () => {
    test('should format processing instructions', () => {
      const stml = '<?xml version="1.0"?><root/>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<?xml version="1.0"?>
<root />`
      );
    });

    test('should format DOCTYPE', () => {
      const stml = '<!DOCTYPE html><root/>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe(
`<!DOCTYPE html>
<root />`
      );
    });
  });

  describe('Custom indentation', () => {
    test('should use custom indent string', () => {
      const stml = '<root><child>text</child></root>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc, { indent: '\t' });
      expect(formatted).toBe(
`<root>
\t<child>text</child>
</root>`
      );
    });

    test('should use custom indent size', () => {
      const stml = '<root><child>text</child></root>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc, { indent: 4 });
      expect(formatted).toBe(
`<root>
    <child>text</child>
</root>`
      );
    });
  });

  describe('Text content formatting', () => {
    test('should inline simple text content', () => {
      const stml = '<element>Simple text</element>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toBe('<element>Simple text</element>');
    });

    test('should format multi-line text with indentation', () => {
      const stml = `<element>
        Line 1
        Line 2
      </element>`;
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      // Text nodes get normalized/trimmed by default
      expect(formatted).toBe(`<element>
  Line 1
Line 2
</element>`);
    });

    test('should preserve whitespace when requested', () => {
      const stml = '<element>  spaced  text  </element>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc, { preserveWhitespace: true });
      expect(formatted).toBe('<element>  spaced  text  </element>');
    });
  });

  describe('Mixed content formatting', () => {
    test('should format mixed text and elements', () => {
      const stml = '<p>Text before <b>bold</b> text after</p>';
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      // Mixed inline content should stay on one line to preserve whitespace
      expect(formatted).toBe('<p>Text before <b>bold</b> text after</p>');
    });

    test('should handle complex nested structures', () => {
      const stml = `<article>
        <header><h1>Title</h1></header>
        <#content><p>Paragraph 1</p><p>Paragraph 2</p></#>
        <footer>Footer text</footer>
      </article>`;
      const doc = parseStml(stml);
      
      const formatted = formatStml(doc);
      expect(formatted).toContain('<article>');
      expect(formatted).toContain('  <header>');
      expect(formatted).toContain('    <h1>Title</h1>');
      expect(formatted).toContain('  <#content>');
      expect(formatted).toContain('    <p>Paragraph 1</p>');
    });
  });

  describe('Pretty print function', () => {
    test('should pretty print with default STML settings', () => {
      const stml = '<root><child attr="value">text</child></root>';
      const doc = parseStml(stml);
      
      const pretty = prettyPrint(doc);
      expect(pretty).toBe(
`<root>
  <child attr="value">text</child>
</root>`
      );
    });

    test('should pretty print in XML mode', () => {
      const stml = '<root><#section>Content</#><tag disabled/></root>';
      const doc = parseStml(stml);
      
      const pretty = prettyPrint(doc, 'xml');
      expect(pretty).toContain('<stml:fragment id="section">');
      expect(pretty).toContain('disabled="true"');
    });
  });

  describe('Fluent API integration', () => {
    test('should format through fluent API', () => {
      const { S } = require('../src');
      const doc = S('<root><child>text</child></root>');
      
      const formatted = doc.format();
      expect(formatted).toBe(
`<root>
  <child>text</child>
</root>`
      );
    });

    test('should format as XML through fluent API', () => {
      const { S } = require('../src');
      const doc = S('<root><#>Fragment content</#></root>');
      
      const formatted = doc.formatXml();
      expect(formatted).toContain('<stml:fragment>');
    });

    test('should pretty print through fluent API', () => {
      const { S } = require('../src');
      const doc = S('<root compact="true"><child/></root>');
      
      const pretty = doc.prettyPrint();
      expect(pretty).toContain('\n');
      expect(pretty).toContain('  <child />');
    });
  });
});