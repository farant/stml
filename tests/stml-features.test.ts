import { describe, test, expect } from 'bun:test';
import { parseStml, toStmlString } from '../src';
import { S } from '../src';
import { NodeType } from '../src/types';

describe('STML-specific features', () => {
  describe('Boolean attributes', () => {
    test('should parse boolean attributes as "true"', () => {
      const stml = '<button disabled>Click me</button>';
      const doc = parseStml(stml);
      const button = doc.rootElement!;
      
      expect(button.attributes.get('disabled')).toBe('true');
    });

    test('should parse multiple boolean attributes', () => {
      const stml = '<input type="checkbox" checked disabled readonly/>';
      const doc = parseStml(stml);
      const input = doc.rootElement!;
      
      expect(input.attributes.get('type')).toBe('checkbox');
      expect(input.attributes.get('checked')).toBe('true');
      expect(input.attributes.get('disabled')).toBe('true');
      expect(input.attributes.get('readonly')).toBe('true');
    });

    test('should serialize boolean attributes without value', () => {
      const stml = '<button disabled>Click me</button>';
      const doc = parseStml(stml);
      const serialized = toStmlString(doc.rootElement!);
      
      expect(serialized).toContain('disabled');
      expect(serialized).not.toContain('disabled="true"');
    });

    test('should work with fluent API', () => {
      const stml = '<form><input checked/><input/></form>';
      const doc = S(stml);
      
      const checkedInputs = doc.find('input[checked]');
      expect(checkedInputs.length).toBe(1);
      expect(checkedInputs.attr('checked')).toBe('true');
    });
  });

  describe('Raw content tags with ! suffix', () => {
    test('should parse raw content tags', () => {
      const stml = '<code!>const x = <Tag>content</Tag>;</code>';
      const doc = parseStml(stml);
      const code = doc.rootElement!;
      
      expect(code.tagName).toBe('code');
      expect(code.isRawContent).toBe(true);
      expect(code.children.length).toBe(1);
      expect(code.children[0]!.type).toBe(NodeType.Text);
    });

    test('should preserve special characters in raw content', () => {
      const stml = '<script!>if (x < 10 && y > 5) { console.log("test"); }</script>';
      const doc = parseStml(stml);
      const script = doc.rootElement!;
      const content = (script.children[0] as any).content;
      
      expect(content).toContain('<');
      expect(content).toContain('>');
      expect(content).toContain('&&');
    });

    test('should serialize raw content tags with ! suffix', () => {
      const stml = '<code!>x < y && y > z</code>';
      const doc = parseStml(stml);
      const serialized = toStmlString(doc.rootElement!);
      
      expect(serialized).toContain('<code!>');
      expect(serialized).toContain('</code>');
    });

    test('should work with attributes', () => {
      const stml = '<pre! class="language-js">const x = <Component />;</pre>';
      const doc = parseStml(stml);
      const pre = doc.rootElement!;
      
      expect(pre.tagName).toBe('pre');
      expect(pre.isRawContent).toBe(true);
      expect(pre.attributes.get('class')).toBe('language-js');
    });

    test('should work with fluent API', () => {
      const stml = '<div><code!>x < 10</code></div>';
      const doc = S(stml);
      
      const code = doc.find('code');
      // Raw content preserves special characters
      expect(code.text()).toContain('<');
    });
  });

  describe('Smart whitespace trimming', () => {
    test('should trim leading and trailing empty lines', () => {
      const stml = `<description>

        This is a description
        with multiple lines

      </description>`;
      const doc = parseStml(stml);
      const text = (doc.rootElement!.children[0] as any).content;
      
      expect(text.startsWith('This is')).toBe(true);
      expect(text.endsWith('lines')).toBe(true);
    });

    test('should normalize indentation to least indented line', () => {
      const stml = `<code>
        function hello() {
          console.log("Hello");
        }
      </code>`;
      const doc = parseStml(stml);
      const text = (doc.rootElement!.children[0] as any).content;
      
      const lines = text.split('\n');
      expect(lines[0]).toBe('function hello() {');
      expect(lines[1]).toBe('  console.log("Hello");');
      expect(lines[2]).toBe('}');
    });

    test('should preserve relative indentation', () => {
      // Use a regular element, not <pre> which preserves exact whitespace
      const stml = `<text>
          Line 1
            Line 2 (indented)
          Line 3
      </text>`;
      const doc = parseStml(stml);
      const text = (doc.rootElement!.children[0] as any).content;
      
      const lines = text.split('\n');
      expect(lines[0]).toBe('Line 1');
      expect(lines[1]).toBe('  Line 2 (indented)');
      expect(lines[2]).toBe('Line 3');
    });

    test('should handle empty lines correctly', () => {
      const stml = `<text>
        First paragraph

        Second paragraph
      </text>`;
      const doc = parseStml(stml);
      const text = (doc.rootElement!.children[0] as any).content;
      
      const lines = text.split('\n');
      expect(lines[0]).toBe('First paragraph');
      expect(lines[1]).toBe('');
      expect(lines[2]).toBe('Second paragraph');
    });

    test('should work with raw content tags', () => {
      // Use raw content (!) to preserve special characters
      const stml = `<code!>
        const x = 10;
        if (x < 20) {
          console.log("Small");
        }
      </code>`;
      const doc = parseStml(stml);
      const text = (doc.rootElement!.children[0] as any).content;
      
      // Raw content preserves exact whitespace
      const lines = text.split('\n');
      expect(lines[1]).toContain('const x = 10;');
      expect(lines[2]).toContain('if (x < 20) {');
      expect(lines[3]).toContain('console.log("Small")');
      expect(lines[4]).toContain('}');
    });

    test('should handle single line text without modification', () => {
      const stml = '<title>Simple Title</title>';
      const doc = parseStml(stml);
      const text = (doc.rootElement!.children[0] as any).content;
      
      expect(text).toBe('Simple Title');
    });
  });

  describe('Combined features', () => {
    test('should work with all features together', () => {
      const stml = `
        <component active labels="widget important">
          <title>My Component</title>
          <code! lang="js" formatted>
            function Component() {
              return <div>Hello</div>;
            }
          </code>
          <description>
            This is a component that does
            amazing things with your data
          </description>
        </component>
      `;
      
      const doc = S(stml);
      
      // Check boolean attribute
      expect(doc.root().attr('active')).toBe('true');
      
      // Check labels (class-like) attribute
      expect(doc.root().hasClass('widget')).toBe(true);
      expect(doc.root().hasClass('important')).toBe(true);
      
      // Check raw content tag
      const code = doc.find('code');
      expect(code.text()).toContain('<div>');
      expect(code.attr('formatted')).toBe('true');
      
      // Check smart whitespace trimming
      const description = doc.find('description').text();
      expect(description.startsWith('This is')).toBe(true);
      expect(description).toContain('amazing things with your data');
    });
  });
});