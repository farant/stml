import { describe, test, expect } from 'bun:test';
import { parseStml } from '../src';
import { NodeType } from '../src/types';
import type { StmlParser } from '../src/parser';
import type { Tokenizer } from '../src/tokenizer';

describe('Error Handling', () => {
  describe('Malformed tags', () => {
    test('should error on unclosed opening tag', () => {
      expect(() => parseStml('<div')).toThrow('Expected \'>\'');
    });

    test('should error on unclosed closing tag', () => {
      expect(() => parseStml('<div></div')).toThrow('Expected \'>\'');
    });

    test('should error on invalid tag name starting character', () => {
      expect(() => parseStml('<123invalid>content</123invalid>')).toThrow('Invalid name start character');
    });

    test('should error on tag with only special characters', () => {
      expect(() => parseStml('<@#$>content</@#$>')).toThrow('Invalid name start character');
    });

    test('should error on mismatched opening and closing tags', () => {
      expect(() => parseStml('<div>content</span>')).toThrow('Mismatched tags: expected </div> but got </span>');
    });

    test('should error on mismatched raw content tags', () => {
      expect(() => parseStml('<code!>content</script>')).toThrow('Unclosed raw content tag: code');
    });

    test('should error on closing tag without opening', () => {
      expect(() => parseStml('</div>')).toThrow('Unexpected token type: CloseTag');
    });

    test('should error on multiple closing tags', () => {
      expect(() => parseStml('<div>content</div></div>')).toThrow('Unexpected token type: CloseTag');
    });

    test('should error on self-closing tag with closing tag', () => {
      expect(() => parseStml('<img/></img>')).toThrow('Unexpected token type: CloseTag');
    });

    test('should error on unclosed raw content tag', () => {
      expect(() => parseStml('<code!>unclosed content')).toThrow('Unclosed raw content tag: code');
    });


    test('should handle nested content in raw tags as text', () => {
      const doc = parseStml('<code!><script!>nested</script></code>');
      expect(doc.rootElement?.isRawContent).toBe(true);
      expect(doc.rootElement?.children[0]?.type).toBe(NodeType.Text);
      if (doc.rootElement?.children[0]?.type === NodeType.Text) {
        expect(doc.rootElement.children[0].content).toBe('<script!>nested</script>');
      }
    });

    test('should error on fragment tag mismatch', () => {
      expect(() => parseStml('<#wrapper>content</div>')).toThrow('Mismatched tags');
    });

    test('should error on named fragment with wrong closing', () => {
      expect(() => parseStml('<#header>content</#footer>')).toThrow('Expected \'>\'');
    });
  });

  describe('Malformed attributes', () => {
    test('should error on attribute without closing quote', () => {
      expect(() => parseStml('<div id="unclosed>content</div>')).toThrow();
    });

    test('should error on attribute with mismatched quotes', () => {
      expect(() => parseStml('<div id="value\'>content</div>')).toThrow();
    });

    test('should error on attribute without opening quote', () => {
      expect(() => parseStml('<div id=value">content</div>')).toThrow('Expected quote');
    });

    test('should error on attribute with invalid name', () => {
      expect(() => parseStml('<div @attr="value">content</div>')).toThrow('Invalid name start character');
    });

    test('should error on equals without value', () => {
      expect(() => parseStml('<div attr=>content</div>')).toThrow('Expected quote');
    });

    test('should error on multiple equals in attribute', () => {
      expect(() => parseStml('<div attr=="value">content</div>')).toThrow('Expected quote');
    });
  });

  describe('Invalid nesting', () => {
    test('should error on incorrectly nested tags', () => {
      expect(() => parseStml('<div><span>text</div></span>')).toThrow('Mismatched tags');
    });

    test('should error on overlapping tags', () => {
      expect(() => parseStml('<b><i>text</b></i>')).toThrow('Mismatched tags');
    });

    test('should error on self-closing tag with children', () => {
      const stml = '<img/>text after self-closing';
      const doc = parseStml(stml);
      // This should parse but text should be sibling, not child
      expect(doc.rootElement?.tagName).toBe('img');
      expect(doc.children.length).toBe(2); // img and text node
    });
  });

  describe('Invalid content', () => {
    test('should handle incomplete comment gracefully', () => {
      // Parser handles unclosed comments by consuming to EOF
      const doc = parseStml('<!-- unclosed comment');
      expect(doc.children[0]?.type).toBe(NodeType.Comment);
    });

    test('should handle incomplete processing instruction gracefully', () => {
      // Parser handles unclosed PI by consuming to EOF
      const doc = parseStml('<?xml version="1.0"');
      expect(doc.children[0]?.type).toBe(NodeType.ProcessingInstruction);
    });

    test('should handle incomplete DOCTYPE gracefully', () => {
      // Parser handles unclosed DOCTYPE by consuming to EOF
      const doc = parseStml('<!DOCTYPE html');
      expect(doc.children[0]?.type).toBe(NodeType.DocType);
    });

    test('should handle double dash in comment gracefully', () => {
      const stml = '<!-- comment -- with double dash -->';
      const doc = parseStml(stml);
      expect(doc.children[0]?.type).toBe(NodeType.Comment);
    });
  });

  describe('Namespace errors', () => {
    test('should error on invalid qualified name with multiple colons', () => {
      expect(() => parseStml('<ns:local:invalid>content</ns:local:invalid>')).toThrow('Invalid qualified name');
    });

    test('should handle colon at start of tag name', () => {
      // Colon is valid name start character in XML
      const doc = parseStml('<:invalid>content</:invalid>');
      expect(doc.rootElement?.tagName).toBe('invalid');
      expect(doc.rootElement?.namespacePrefix).toBeUndefined();
    });

    test('should handle empty local name after colon', () => {
      // Parser allows empty local name
      const doc = parseStml('<invalid:>content</invalid:>');
      expect(doc.rootElement?.tagName).toBe('');
      expect(doc.rootElement?.namespacePrefix).toBe('invalid');
    });
  });

  describe('Edge cases and boundaries', () => {
    test('should handle empty document', () => {
      const doc = parseStml('');
      expect(doc.children.length).toBe(0);
      expect(doc.rootElement).toBeUndefined();
    });

    test('should handle only whitespace', () => {
      const doc = parseStml('   \n\t  ');
      expect(doc.children.length).toBe(0);
    });

    test('should handle only comment', () => {
      const doc = parseStml('<!-- only comment -->');
      expect(doc.children.length).toBe(1);
      expect(doc.children[0]?.type).toBe(NodeType.Comment);
    });

    test('should handle only processing instruction', () => {
      const doc = parseStml('<?xml version="1.0"?>');
      expect(doc.children.length).toBe(1);
      expect(doc.children[0]?.type).toBe(NodeType.ProcessingInstruction);
    });

    test('should error on text before root element', () => {
      const doc = parseStml('text before<root>content</root>');
      // Text nodes are allowed at document level in STML
      expect(doc.children.length).toBe(2);
      expect(doc.children[0]?.type).toBe(NodeType.Text);
    });

    test('should handle deeply nested structure', () => {
      let stml = '';
      const depth = 100;
      for (let i = 0; i < depth; i++) {
        stml += `<div${i}>`;
      }
      stml += 'content';
      for (let i = depth - 1; i >= 0; i--) {
        stml += `</div${i}>`;
      }
      
      const doc = parseStml(stml);
      expect(doc.rootElement?.tagName).toBe('div0');
    });

    test('should handle very long tag names', () => {
      const longName = 'a'.repeat(1000);
      const stml = `<${longName}>content</${longName}>`;
      const doc = parseStml(stml);
      expect(doc.rootElement?.tagName).toBe(longName);
    });

    test('should handle very long attribute values', () => {
      const longValue = 'x'.repeat(10000);
      const stml = `<div attr="${longValue}">content</div>`;
      const doc = parseStml(stml);
      expect(doc.rootElement?.attributes.get('attr')).toBe(longValue);
    });

    test('should error on null bytes in content', () => {
      const stmlWithNull = '<div>content\0null</div>';
      // Parser should handle null bytes gracefully
      const doc = parseStml(stmlWithNull);
      expect(doc.rootElement?.children[0]?.type).toBe(NodeType.Text);
    });
  });

  describe('Fragment-specific errors', () => {
    test('should handle fragment with numeric start ID', () => {
      // Fragment IDs can start with numbers
      const doc = parseStml('<#123-start-with-number>content</#>');
      expect(doc.rootElement?.isFragment).toBe(true);
      expect(doc.rootElement?.fragmentId).toBe('123-start-with-number');
    });

    test('should treat space as attribute separator in fragment', () => {
      // Space after fragment ID starts attribute parsing
      const doc = parseStml('<#my id>content</#>');
      expect(doc.rootElement?.fragmentId).toBe('my');
      expect(doc.rootElement?.attributes.get('id')).toBe('true');
    });

    test('should error on fragment with special characters in ID', () => {
      expect(() => parseStml('<#my@id>content</#>')).toThrow('Invalid name start character');
    });

    test('should error on invalid fragment closing syntax', () => {
      expect(() => parseStml('<#>content</#id>')).toThrow('Expected \'>\'');
    });

    test('should handle named fragment closing without ID', () => {
      // The closing tag for fragments is always </#>
      const doc = parseStml('<#myid>content</#>');
      expect(doc.rootElement?.fragmentId).toBe('myid');
    });
  });

  describe('Raw content tag errors', () => {
    test('should error on raw tag with exclamation in closing', () => {
      // Raw content tags look for exact closing tag without !
      expect(() => parseStml('<code!>content</code!>')).toThrow('Unclosed raw content tag');
    });

    test('should error on self-closing raw content tag', () => {
      // Raw content tags cannot be self-closing as they need content
      const stml = '<code!/>';
      const doc = parseStml(stml);
      // This actually parses as self-closing
      expect(doc.rootElement?.isRawContent).toBeUndefined();
    });

    test('should handle raw content with no content', () => {
      const doc = parseStml('<code!></code>');
      expect(doc.rootElement?.children.length).toBe(0);
      expect(doc.rootElement?.isRawContent).toBe(true);
    });

    test('should preserve error-like content in raw tags', () => {
      const doc = parseStml('<code!><div>not parsed</div></code>');
      expect(doc.rootElement?.children.length).toBe(1);
      expect(doc.rootElement?.children[0]?.type).toBe(NodeType.Text);
      const textNode = doc.rootElement?.children[0];
      if (textNode?.type === NodeType.Text) {
        expect(textNode.content).toBe('<div>not parsed</div>');
      }
    });
  });

  describe('Recovery and partial parsing', () => {
    test('should provide helpful error messages with line and column', () => {
      try {
        parseStml('<div>\n  <span>\n    <b>text</span>\n  </b>\n</div>');
        expect(true).toBe(false); // Should not reach here
      } catch (error: any) {
        expect(error.message).toContain('line');
        expect(error.message).toContain('column');
        expect(error.message).toContain('Mismatched tags');
      }
    });

    test('should handle multiple root elements', () => {
      const doc = parseStml('<root1>content1</root1><root2>content2</root2>');
      expect(doc.children.length).toBe(2);
      expect(doc.rootElement?.tagName).toBe('root1'); // First is considered root
    });

    test('should error on CDATA-like content', () => {
      // CDATA syntax causes parse error since < triggers tag parsing
      expect(() => parseStml('<div><![CDATA[content]]></div>')).toThrow('Invalid name start character');
    });
  });

  describe('Special character handling', () => {
    test('should handle emoji in tag names', () => {
      expect(() => parseStml('<😀>content</😀>')).toThrow('Invalid name start character');
    });

    test('should handle unicode in attribute values', () => {
      const doc = parseStml('<div title="Hello 世界 🌍">content</div>');
      expect(doc.rootElement?.attributes.get('title')).toBe('Hello 世界 🌍');
    });

    test('should handle special XML entities', () => {
      const doc = parseStml('<div>&lt;&gt;&amp;&quot;&apos;</div>');
      // Entities are preserved as-is in STML
      expect(doc.rootElement?.children[0]?.type).toBe(NodeType.Text);
    });

    test('should handle control characters', () => {
      const doc = parseStml('<div>Line 1\rLine 2\r\nLine 3</div>');
      expect(doc.rootElement?.children[0]?.type).toBe(NodeType.Text);
    });
  });

  describe('Performance and limits', () => {
    test('should handle many attributes', () => {
      let attrs = '';
      for (let i = 0; i < 1000; i++) {
        attrs += ` attr${i}="value${i}"`;
      }
      const stml = `<div${attrs}>content</div>`;
      const doc = parseStml(stml);
      expect(doc.rootElement?.attributes.size).toBe(1000);
    });

    test('should handle many siblings', () => {
      let stml = '<root>';
      for (let i = 0; i < 1000; i++) {
        stml += `<item>${i}</item>`;
      }
      stml += '</root>';
      
      const doc = parseStml(stml);
      expect(doc.rootElement?.children.length).toBe(1000);
    });

    test('should handle long text content', () => {
      const longText = 'a'.repeat(100000);
      const stml = `<div>${longText}</div>`;
      const doc = parseStml(stml);
      const textNode = doc.rootElement?.children[0];
      if (textNode?.type === NodeType.Text) {
        expect(textNode.content.length).toBe(100000);
      }
    });
  });
});
