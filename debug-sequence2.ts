import { parseStml } from './src';

const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;
const doc = parseStml(stml);

function inspect(node: any, indent = 0) {
  const spaces = '  '.repeat(indent);
  if (node.type === 'Document') {
    console.log(spaces + 'Document:');
    node.children.forEach((c: any) => inspect(c, indent + 1));
  } else if (node.type === 'Element') {
    console.log(spaces + `Element: ${node.tagName}, __forwardCapture: ${node.__forwardCapture}, __backwardCapture: ${node.__backwardCapture}, __sandwichCapture: ${node.__sandwichCapture}`);
    if (node.children) {
      node.children.forEach((c: any) => inspect(c, indent + 1));
    }
  } else if (node.type === 'Text') {
    console.log(spaces + `Text: "${node.content}"`);
  }
}

console.log('Before capture processing:');
inspect(doc);