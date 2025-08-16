import { S } from './src';

const stml = `<outer ((>
<inner (>deep text
<span>sibling</span>`;

console.log('Input:', stml);
console.log('\nWhat should happen:');
console.log('1. Parser creates: outer(capture=2), inner(capture=1), text("deep text"), span');
console.log('2. Process siblings first: inner captures "deep text" -> inner has child "deep text"');
console.log('3. Then outer captures 2 processed siblings: inner (with child) and span');
console.log('4. Result: outer contains [inner (with "deep text"), span]');

const doc = S(stml);
console.log('\nActual output:');
console.log(doc.format());

const outer = doc.find('outer').first();
console.log('\nOuter children:', outer?.children().length);
outer?.children().each((el, i) => {
  const node = el as any;
  console.log(`  - type: ${node.type}, tagName: ${node.tagName}, content: ${node.content}`);
  console.log('    node keys:', Object.keys(node));
});

const inner = outer?.find('inner').first();
console.log('\nInner children:', inner?.children().length);
console.log('Inner text:', inner?.text());