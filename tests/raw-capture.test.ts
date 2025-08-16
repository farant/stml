import { describe, test, expect } from 'bun:test';
import { S } from '../src';

describe('Raw Tag Forward Capture', () => {
  test('single line capture with <tag! (>', () => {
    const stml = `<code! (>const x = 5;
const y = 10;
console.log(x + y);`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.isRawContent).toBe(true);
    expect(code?.text()).toBe('const x = 5;');
  });

  test('two line capture with <tag! ((>', () => {
    const stml = `<code! ((>const x = 5;
const y = 10;
console.log(x + y);`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.isRawContent).toBe(true);
    expect(code?.text()).toBe('const x = 5;\nconst y = 10;');
  });

  test('three line capture with <tag! (((>', () => {
    const stml = `<code! (((>function add(a, b) {
  return a + b;
}
console.log(add(1, 2));`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.isRawContent).toBe(true);
    expect(code?.text()).toBe('function add(a, b) {\n  return a + b;\n}');
  });

  test('captures exact number of lines', () => {
    const stml = `<script! ((>line one
line two
line three
line four`;
    
    const doc = S(stml);
    const script = doc.find('script').first();
    
    expect(script?.text()).toBe('line one\nline two');
  });

  test('skips empty first line and captures next line', () => {
    const stml = `<code! (>
const x = 5;`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Should skip the empty line and capture "const x = 5;"
    expect(code?.text()).toBe('const x = 5;');
  });

  test('captures whitespace on same line if present', () => {
    const stml = `<code! (>   \nconst x = 5;`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Whitespace-only is treated as empty, so it skips to next line
    expect(code?.text()).toBe('const x = 5;');
  });

  test('handles inline content on same line', () => {
    const stml = `<code! (>inline code here`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.text()).toBe('inline code here');
  });

  test('preserves special characters and spacing', () => {
    const stml = `<code! ((>  if (x < 10 && y > 5) {
    console.log("Values in range");`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.text()).toBe('  if (x < 10 && y > 5) {\n    console.log("Values in range");');
  });

  test('multiple raw capture tags in document', () => {
    const stml = `
<example>
  <code! (>const x = 5;
  const y = 10;
  <script! ((>function test() {
    return true;
  }
  console.log(test());
  <style! (>body { margin: 0; }
  h1 { color: blue; }
</example>`;
    
    const doc = S(stml);
    
    const code = doc.find('code').first();
    expect(code?.text()).toBe('const x = 5;');
    
    const script = doc.find('script').first();
    expect(script?.text()).toBe('function test() {\n    return true;');
    
    const style = doc.find('style').first();
    expect(style?.text()).toBe('body { margin: 0; }');
  });

  test('captures from position after > not from next line', () => {
    const stml = `<code! (>first part of line
second line`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.text()).toBe('first part of line');
  });

  test('handles Windows line endings', () => {
    const stml = `<code! ((>line one\r\nline two\r\nline three`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Should capture two lines regardless of line ending type
    expect(code?.text()).toBe('line one\nline two');
  });

  test('captures nothing when no content after >', () => {
    const stml = `<code! (>`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.text()).toBe('');
  });

  test('nested tags after captured content', () => {
    const stml = `<div>
  <code! (>captured line
  <span>This is a separate element</span>
</div>`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    const span = doc.find('span').first();
    
    expect(code?.text()).toBe('captured line');
    expect(span?.text()).toBe('This is a separate element');
    expect(span?.parent()?.tagName()).toBe('div');
  });

  test('serialization preserves raw content', () => {
    const stml = `<code! ((>const x = 5;
const y = 10;`;
    
    const doc = S(stml);
    const output = doc.toString();
    
    // Raw capture tags serialize with ! to preserve raw nature
    expect(output).toContain('<code!>const x = 5;\nconst y = 10;</code>');
  });

  test('large capture count captures all available lines', () => {
    const stml = `<code! ((((((((((>line 1
line 2
line 3`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Should capture all 3 lines even though we asked for 10
    expect(code?.text()).toBe('line 1\nline 2\nline 3');
  });

  test('dedents captured lines when first line is empty', () => {
    const stml = `<code! (((>
      function test() {
        return true;
      }`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Should dedent the captured lines
    expect(code?.text()).toBe('function test() {\n  return true;\n}');
  });

  test('preserves relative indentation when dedenting', () => {
    const stml = `<code! ((((>
        if (condition) {
          doSomething();
            nestedMore();
        }`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Should remove common indentation but preserve relative indents
    expect(code?.text()).toBe('if (condition) {\n  doSomething();\n    nestedMore();\n}');
  });

  test('handles mixed empty and indented lines', () => {
    const stml = `<code! ((((>
      line 1

      line 3
        indented`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Empty line should remain empty, indentation should be preserved
    expect(code?.text()).toBe('line 1\n\nline 3\n  indented');
  });

  test('no dedent when content on same line', () => {
    const stml = `<code! ((>    function test() {
        return true;
      }`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    // Should NOT dedent since there's content on the first line
    expect(code?.text()).toBe('    function test() {\n        return true;');
  });

  test('empty first line with immediate newline', () => {
    const stml = `<code! ((>
line 1
line 2`;
    
    const doc = S(stml);
    const code = doc.find('code').first();
    
    expect(code?.text()).toBe('line 1\nline 2');
  });
});