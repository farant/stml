import { parseStml } from './src';

const stml = `<forward (> <) backward >`;
console.log('Simple case:', stml);

const doc = parseStml(stml);

console.log('\nParsed structure (before capture processing):');
function inspect(node: any, indent = 0) {
  const spaces = '  '.repeat(indent);
  if (node.type === 'Document') {
    console.log(spaces + 'Document:');
    node.children.forEach((c: any) => inspect(c, indent + 1));
  } else if (node.type === 'Element') {
    console.log(spaces + `Element: ${node.tagName}, __forwardCapture: ${node.__forwardCapture}, __backwardCapture: ${node.__backwardCapture}`);
    if (node.children) {
      node.children.forEach((c: any) => inspect(c, indent + 1));
    }
  } else if (node.type === 'Text') {
    console.log(spaces + `Text: "${node.content}"`);
  }
}
inspect(doc);