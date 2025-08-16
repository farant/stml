import { parseStml } from './src';

const stml = `<forward (> <) backward >`;

// Parse but bypass capture processing
import { StmlParser } from './src/parser';
import { Tokenizer } from './src/tokenizer';

class NoCaptureParser extends StmlParser {
  parse(): any {
    const document: any = {
      type: 'Document',
      children: []
    };

    while ((this as any).peek().type !== 'EOF') {
      const node = (this as any).parseNode();
      if (node) {
        node.parent = document;
        document.children.push(node);
      }
    }

    // Skip capture processing
    return document;
  }
}

const parser = new NoCaptureParser(stml);
const docBeforeCapture = parser.parse();

console.log('Before capture processing:');
console.log('Document has', docBeforeCapture.children.length, 'children');
docBeforeCapture.children.forEach((child: any) => {
  console.log(`  - ${child.tagName}: __forwardCapture=${child.__forwardCapture}, __backwardCapture=${child.__backwardCapture}`);
});

// Now with capture processing
const docAfterCapture = parseStml(stml);
console.log('\nAfter capture processing:');

function inspect(node: any, indent = 0) {
  const spaces = '  '.repeat(indent);
  if (node.type === 'Document') {
    console.log(spaces + 'Document:');
    node.children.forEach((c: any) => inspect(c, indent + 1));
  } else if (node.type === 'Element') {
    console.log(spaces + `Element: ${node.tagName}`);
    if (node.children && node.children.length > 0) {
      node.children.forEach((c: any) => inspect(c, indent + 1));
    }
  }
}
inspect(docAfterCapture);