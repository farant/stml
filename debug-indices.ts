import { parseStml } from './src';

const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;
const doc = parseStml(stml);

// Check the actual children indices
console.log('Document children:');
doc.children.forEach((child, i) => {
  if (child.type === 'Element') {
    console.log(`  ${i}: Element <${(child as any).tagName}>`);
  } else if (child.type === 'Text') {
    console.log(`  ${i}: Text "${(child as any).content}"`);
  }
});