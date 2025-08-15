import { describe, test, expect } from 'bun:test';
import { parseStml, toStmlString, toXmlString } from '../src';

describe('XML Serialization', () => {
  describe('Fragment conversion', () => {
    test('should convert anonymous fragments to stml:fragment', () => {
      const stml = '<#>Content</#>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<stml:fragment>Content</stml:fragment>');
      
      // STML mode should preserve fragment syntax
      const stmlOut = toStmlString(doc.rootElement!);
      expect(stmlOut).toBe('<#>Content</#>');
    });

    test('should convert named fragments with id attribute', () => {
      const stml = '<#header>Header Content</#>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<stml:fragment id="header">Header Content</stml:fragment>');
    });

    test('should preserve other attributes on fragments', () => {
      const stml = '<#wrapper labels="container" data-test="value">Content</#>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toContain('id="wrapper"');
      expect(xml).toContain('labels="container"');
      expect(xml).toContain('data-test="value"');
      expect(xml).toContain('<stml:fragment');
      expect(xml).toContain('</stml:fragment>');
    });

    test('should handle self-closing fragments', () => {
      const stml = '<#placeholder/>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<stml:fragment id="placeholder"/>');
    });

    test('should handle nested fragments', () => {
      const stml = `<#outer>
  <#inner>Content</#>
</#>`;
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toContain('<stml:fragment id="outer">');
      expect(xml).toContain('<stml:fragment id="inner">');
      expect(xml).toContain('</stml:fragment>');
    });
  });

  describe('Raw content tag conversion', () => {
    test('should convert raw content tags to CDATA', () => {
      const stml = '<code!>x < 10 && y > 5</code>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<code><![CDATA[x < 10 && y > 5]]></code>');
      
      // STML mode should preserve ! syntax
      const stmlOut = toStmlString(doc.rootElement!);
      expect(stmlOut).toBe('<code!>x < 10 && y > 5</code>');
    });

    test('should handle empty raw content tags', () => {
      const stml = '<script!></script>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<script></script>');
    });

    test('should handle raw content with attributes', () => {
      const stml = '<code! lang="javascript">const x = 10;</code>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<code lang="javascript"><![CDATA[const x = 10;]]></code>');
    });
  });

  describe('Boolean attribute conversion', () => {
    test('should convert boolean attributes to key="true" in XML', () => {
      const stml = '<button disabled>Click</button>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<button disabled="true">Click</button>');
      
      // STML mode should preserve boolean syntax
      const stmlOut = toStmlString(doc.rootElement!);
      expect(stmlOut).toBe('<button disabled>Click</button>');
    });

    test('should handle multiple boolean attributes', () => {
      const stml = '<input checked readonly disabled/>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toContain('checked="true"');
      expect(xml).toContain('readonly="true"');
      expect(xml).toContain('disabled="true"');
    });
  });

  describe('Complete document conversion', () => {
    test('should convert complex STML document to valid XML', () => {
      const stml = `<article>
  <#header-section labels="top">
    <h1>Title</h1>
  </#>
  <content>
    <code!>if (x < 10) { return true; }</code>
    <p>Regular paragraph</p>
  </content>
  <footer hidden>
    <#>Anonymous fragment</#>
  </footer>
</article>`;
      
      const doc = parseStml(stml);
      const xml = toXmlString(doc);
      
      // Check fragment conversion
      expect(xml).toContain('<stml:fragment id="header-section" labels="top">');
      expect(xml).toContain('<stml:fragment>Anonymous fragment</stml:fragment>');
      
      // Check CDATA conversion
      expect(xml).toContain('<code><![CDATA[if (x < 10) { return true; }]]></code>');
      
      // Check boolean attribute
      expect(xml).toContain('<footer hidden="true">');
      
      // Should be valid XML structure
      expect(xml).toContain('<article>');
      expect(xml).toContain('</article>');
    });
  });

  describe('Serialization functions', () => {
    test('toStmlString preserves STML format', () => {
      const stml = '<#test>Content</#>';
      const doc = parseStml(stml);
      
      const result = toStmlString(doc.rootElement!);
      expect(result).toBe('<#test>Content</#>');
    });

    test('toXmlString converts to XML format', () => {
      const stml = '<#test>Content</#>';
      const doc = parseStml(stml);
      
      const xml = toXmlString(doc.rootElement!);
      expect(xml).toBe('<stml:fragment id="test">Content</stml:fragment>');
    });

    test('indentation works with both functions', () => {
      const stml = `<root>
  <child>Text</child>
</root>`;
      const doc = parseStml(stml);
      
      const xmlIndented = toXmlString(doc.rootElement!, 1);
      expect(xmlIndented).toContain('  <root>');
      expect(xmlIndented).toContain('    <child>');
      
      const stmlIndented = toStmlString(doc.rootElement!, 1);
      expect(stmlIndented).toContain('  <root>');
      expect(stmlIndented).toContain('    <child>');
    });
  });

  describe('Round-trip compatibility', () => {
    test('should maintain data integrity in XML mode', () => {
      const stml = `<root>
  <#section>
    <item>One</item>
    <item>Two</item>
  </#>
  <code!>x < y</code>
  <flag enabled/>
</root>`;
      
      const doc = parseStml(stml);
      
      // Convert to XML
      const xml = toXmlString(doc);
      
      // Should contain all the data
      expect(xml).toContain('One');
      expect(xml).toContain('Two');
      expect(xml).toContain('x < y');
      expect(xml).toContain('enabled="true"');
      
      // Should be valid XML with namespaced fragments
      expect(xml).toContain('<stml:fragment id="section">');
      expect(xml).toContain('<![CDATA[x < y]]>');
    });
  });
});