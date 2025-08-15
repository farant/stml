import { describe, test, expect } from 'bun:test';
import { parseStml, getOuterStml, getOuterXml, getInnerStml, getInnerXml } from '../src';
import { S } from '../src';

describe('HTML/STML methods', () => {
  describe('Standalone functions', () => {
    test('getOuterStml returns complete element', () => {
      const stml = '<div id="test" labels="container">Content</div>';
      const doc = parseStml(stml);
      
      const outer = getOuterStml(doc.rootElement!);
      expect(outer).toBe('<div id="test" labels="container">Content</div>');
    });

    test('getOuterXml converts to XML format', () => {
      const stml = '<#wrapper disabled>Content</#>';
      const doc = parseStml(stml);
      
      const outer = getOuterXml(doc.rootElement!);
      expect(outer).toBe('<stml:fragment id="wrapper" disabled="true">Content</stml:fragment>');
    });

    test('getInnerStml returns only children', () => {
      const stml = '<parent><child1>One</child1><child2>Two</child2></parent>';
      const doc = parseStml(stml);
      
      const inner = getInnerStml(doc.rootElement!);
      expect(inner).toBe('<child1>One</child1><child2>Two</child2>');
    });

    test('getInnerXml returns children in XML format', () => {
      const stml = '<parent><#>Fragment</#><code!>x < y</code></parent>';
      const doc = parseStml(stml);
      
      const inner = getInnerXml(doc.rootElement!);
      expect(inner).toBe('<stml:fragment>Fragment</stml:fragment><code><![CDATA[x < y]]></code>');
    });

    test('handles empty elements', () => {
      const stml = '<empty/>';
      const doc = parseStml(stml);
      
      expect(getInnerStml(doc.rootElement!)).toBe('');
      expect(getInnerXml(doc.rootElement!)).toBe('');
    });

    test('handles text nodes', () => {
      const stml = '<root>Text content</root>';
      const doc = parseStml(stml);
      
      const textNode = doc.rootElement!.children[0]!;
      expect(getInnerStml(textNode)).toBe('');
      expect(getInnerXml(textNode)).toBe('');
    });
  });

  describe('Fluent API methods', () => {
    test('outerHTML returns outer STML', () => {
      const doc = S('<div id="test">Content</div>');
      
      expect(doc.outerHTML()).toBe('<div id="test">Content</div>');
      expect(doc.outerStml()).toBe('<div id="test">Content</div>');
    });

    test('outerXml returns outer XML', () => {
      const doc = S('<#section enabled>Text</#>');
      
      expect(doc.outerXml()).toBe('<stml:fragment id="section" enabled="true">Text</stml:fragment>');
    });

    test('innerHTML returns inner content', () => {
      const doc = S('<wrapper><span>Child 1</span><span>Child 2</span></wrapper>');
      const wrapper = doc.find('wrapper');
      
      expect(wrapper.innerHTML()).toBe('<span>Child 1</span><span>Child 2</span>');
      expect(wrapper.innerStml()).toBe('<span>Child 1</span><span>Child 2</span>');
    });

    test('innerXml returns inner content in XML', () => {
      const doc = S('<parent><code!>&lt;tag&gt;</code></parent>');
      const parent = doc.find('parent');
      
      expect(parent.innerXml()).toBe('<code><![CDATA[&lt;tag&gt;]]></code>');
    });

    test('html() as getter returns innerHTML', () => {
      const doc = S('<div><p>Paragraph</p></div>');
      const div = doc.find('div');
      
      expect(div.html()).toBe('<p>Paragraph</p>');
    });

    test('html() as setter replaces content', () => {
      const doc = S('<div>Old content</div>');
      
      doc.html('<span>New content</span>');
      expect(doc.html()).toBe('<span>New content</span>');
    });

    test('works with selected children', () => {
      const doc = S(`
        <root>
          <div id="one">First</div>
          <div id="two">Second</div>
        </root>
      `);
      
      const selected = doc.find('#two');
      expect(selected.outerHTML()).toBe('<div id="two">Second</div>');
      expect(selected.innerHTML()).toBe('Second');
    });

    test('returns empty string for empty selection', () => {
      const doc = S('<root></root>');
      const empty = doc.find('.nonexistent');
      
      expect(empty.outerHTML()).toBe('');
      expect(empty.innerHTML()).toBe('');
      expect(empty.outerXml()).toBe('');
      expect(empty.innerXml()).toBe('');
    });
  });

  describe('Complex scenarios', () => {
    test('handles nested fragments in XML mode', () => {
      const stml = `<article>
        <#header>
          <h1>Title</h1>
          <#meta>
            <author>John</author>
          </#>
        </#>
      </article>`;
      
      const doc = S(stml);
      const header = doc.find('#header');
      
      const outerXml = header.outerXml();
      expect(outerXml).toContain('<stml:fragment id="header">');
      expect(outerXml).toContain('<stml:fragment id="meta">');
      expect(outerXml).toContain('<author>John</author>');
    });

    test('preserves raw content correctly', () => {
      const doc = S('<code!>if (x < 10) { return true; }</code>');
      
      const outerStml = doc.outerHTML();
      expect(outerStml).toBe('<code!>if (x < 10) { return true; }</code>');
      
      const outerXml = doc.outerXml();
      expect(outerXml).toBe('<code><![CDATA[if (x < 10) { return true; }]]></code>');
    });

    test('html setter with fragments', () => {
      const doc = S('<container></container>');
      const container = doc.find('container');
      
      container.html('<#wrapper><item>One</item><item>Two</item></#>');
      
      const result = container.innerHTML();
      expect(result).toContain('<#wrapper>');
      expect(result).toContain('<item>One</item>');
      expect(result).toContain('<item>Two</item>');
      expect(result).toContain('</#>');
      
      const xmlResult = container.innerXml();
      expect(xmlResult).toContain('<stml:fragment id="wrapper">');
    });

    test('multiple elements selection', () => {
      const doc = S(`
        <root>
          <p>First</p>
          <p>Second</p>
          <p>Third</p>
        </root>
      `);
      
      const paragraphs = doc.find('p');
      
      // Methods work on first element
      expect(paragraphs.outerHTML()).toBe('<p>First</p>');
      expect(paragraphs.innerHTML()).toBe('First');
      
      // Setter affects all matched elements
      paragraphs.html('<strong>Updated</strong>');
      
      // Check all were updated
      doc.find('p').each((p) => {
        expect(S(p).innerHTML()).toBe('<strong>Updated</strong>');
      });
    });
  });

  describe('Edge cases', () => {
    test('handles document nodes', () => {
      const stml = '<root>Content</root>';
      const doc = parseStml(stml);
      
      const docOuter = getOuterStml(doc);
      expect(docOuter).toBe('<root>Content</root>');
      
      const docInner = getInnerStml(doc);
      expect(docInner).toBe('<root>Content</root>');
    });

    test('handles boolean attributes in both modes', () => {
      const doc = S('<button disabled selected>Click</button>');
      
      const stmlOut = doc.outerHTML();
      expect(stmlOut).toBe('<button disabled selected>Click</button>');
      
      const xmlOut = doc.outerXml();
      expect(xmlOut).toBe('<button disabled="true" selected="true">Click</button>');
    });

    test('preserves whitespace in raw content', () => {
      const doc = S(`<code!>
  function test() {
    return true;
  }
</code>`);
      
      const inner = doc.innerHTML();
      expect(inner).toContain('function test()');
      expect(inner).toContain('  return true;');
    });
  });
});