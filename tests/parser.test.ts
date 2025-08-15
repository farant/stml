import { describe, test, expect } from 'bun:test';
import { StmlParser } from '../src/parser';
import { NodeType } from '../src/types';
import { getElementsByTagName, getElementById, getTextContent, toStmlString } from '../src/utils';

describe('STML Parser', () => {
  test('should parse simple STML', () => {
    const xml = '<root>Hello World</root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.type).toBe(NodeType.Document);
    expect(doc.rootElement).toBeDefined();
    expect(doc.rootElement?.tagName).toBe('root');
    expect(doc.rootElement?.children.length).toBe(1);
    expect(doc.rootElement?.children[0]?.type).toBe(NodeType.Text);
  });

  test('should parse STML with attributes', () => {
    const xml = '<person name="John" age="30" />';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement?.attributes.get('name')).toBe('John');
    expect(doc.rootElement?.attributes.get('age')).toBe('30');
  });

  test('should parse nested elements', () => {
    const xml = `
      <book>
        <title>XML Parser</title>
        <author>
          <name>John Doe</name>
          <email>john@example.com</email>
        </author>
      </book>
    `;
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement?.tagName).toBe('book');
    expect(doc.rootElement?.children.length).toBeGreaterThan(0);
    
    const titles = getElementsByTagName(doc, 'title');
    expect(titles.length).toBe(1);
    expect(titles[0] ? getTextContent(titles[0]).trim() : '').toBe('XML Parser');
  });

  test('should parse self-closing tags', () => {
    const xml = '<root><empty/><another /></root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement).toBeDefined();
    const root = doc.rootElement!;
    expect(root.children.length).toBe(2);
    expect(root.children[0]?.type).toBe(NodeType.Element);
    expect((root.children[0] as any).tagName).toBe('empty');
  });

  test('should parse comments', () => {
    const xml = '<root><!-- This is a comment --><data>test</data></root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement).toBeDefined();
    const root = doc.rootElement!;
    expect(root.children[0]?.type).toBe(NodeType.Comment);
    expect((root.children[0] as any).content).toBe(' This is a comment ');
  });

  test('should parse CDATA sections', () => {
    const xml = '<root><![CDATA[<html>Some HTML</html>]]></root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement).toBeDefined();
    const root = doc.rootElement!;
    expect(root.children[0]?.type).toBe(NodeType.CData);
    expect((root.children[0] as any).content).toBe('<html>Some HTML</html>');
  });

  test('should parse processing instructions', () => {
    const xml = '<?xml version="1.0" encoding="UTF-8"?><root>data</root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.children[0]?.type).toBe(NodeType.ProcessingInstruction);
    expect((doc.children[0] as any).target).toBe('xml');
  });

  test('should parse DOCTYPE declaration', () => {
    const xml = '<!DOCTYPE html><html><body>test</body></html>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.docType).toBeDefined();
    expect(doc.docType?.declaration).toBe('html');
  });

  test('should handle namespaces', () => {
    const xml = '<root xmlns:custom="http://example.com"><custom:element>value</custom:element></root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement).toBeDefined();
    const root = doc.rootElement!;
    expect(root.attributes.get('xmlns:custom')).toBe('http://example.com');
    
    const child = root.children[0] as any;
    expect(child.namespacePrefix).toBe('custom');
    expect(child.tagName).toBe('element');
  });

  test('should throw error on mismatched tags', () => {
    const xml = '<root><nested>content</root></nested>';
    const parser = new StmlParser(xml);
    
    expect(() => parser.parse()).toThrow('Mismatched tags');
  });

  test('should handle mixed content', () => {
    const xml = '<p>This is <b>bold</b> and <i>italic</i> text.</p>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement).toBeDefined();
    const p = doc.rootElement!;
    expect(p.tagName).toBe('p');
    expect(p.children.length).toBe(5);
    expect(p.children[0]?.type).toBe(NodeType.Text);
    expect(p.children[1]?.type).toBe(NodeType.Element);
    expect((p.children[1] as any).tagName).toBe('b');
  });

  test('getElementById should find element by id', () => {
    const xml = '<root><div id="test">Content</div><div id="another">More</div></root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    const element = getElementById(doc, 'test');
    expect(element).toBeDefined();
    expect(element?.tagName).toBe('div');
    expect(element ? getTextContent(element).trim() : '').toBe('Content');
  });

  test('getElementsByTagName should find all matching elements', () => {
    const xml = '<root><item>1</item><item>2</item><nested><item>3</item></nested></root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    const items = getElementsByTagName(doc, 'item');
    expect(items.length).toBe(3);
  });

  test('toStmlString should serialize back to STML', () => {
    const xml = '<root><child attr="value">text</child></root>';
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.rootElement).toBeDefined();
    const serialized = toStmlString(doc.rootElement!);
    expect(serialized).toContain('<root>');
    expect(serialized).toContain('<child attr="value">');
    expect(serialized).toContain('text');
  });

  test('should handle complex XML document', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <!DOCTYPE note>
      <note priority="high" xmlns:custom="http://example.com">
        <to>User</to>
        <from>System</from>
        <heading>Reminder</heading>
        <body>
          <p>Don't forget the <b>meeting</b> tomorrow!</p>
          <!-- Important note -->
          <custom:metadata>
            <custom:timestamp>2024-01-01</custom:timestamp>
          </custom:metadata>
          <![CDATA[Some raw data: <>&"']]>
        </body>
      </note>`;
    
    const parser = new StmlParser(xml);
    const doc = parser.parse();
    
    expect(doc.docType?.declaration).toBe('note');
    expect(doc.rootElement?.tagName).toBe('note');
    expect(doc.rootElement?.attributes.get('priority')).toBe('high');
    
    const to = getElementsByTagName(doc, 'to')[0];
    expect(to ? getTextContent(to).trim() : '').toBe('User');
    
    const metadata = getElementsByTagName(doc, 'metadata')[0];
    expect(metadata?.namespacePrefix).toBe('custom');
  });
});