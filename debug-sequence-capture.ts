import { parseStml } from './src';
import { StmlParser } from './src/parser';

const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;

// Parse without capture processing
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

    return document;
  }
}

const parser = new NoCaptureParser(stml);
const docBeforeCapture = parser.parse();

console.log('Before capture processing:');
docBeforeCapture.children.forEach((child: any, i: number) => {
  if (child.type === 'Text') {
    console.log(`  ${i}: Text: "${child.content}"`);
  } else {
    console.log(`  ${i}: ${child.tagName}: __forwardCapture=${child.__forwardCapture}, __backwardCapture=${child.__backwardCapture}, __sandwichCapture=${child.__sandwichCapture}`);
  }
});

// Now manually trace what should happen:
console.log('\nExpected capture processing:');
console.log('1. Process document children left to right');
console.log('2. Hit forward with __forwardCapture=1');
console.log('   - Capture next non-comment sibling: backward');
console.log('   - Continue with remaining siblings');
console.log('3. Hit middle with __sandwichCapture=true');
console.log('   - Capture previous non-comment sibling: forward (now with backward inside)');
console.log('   - Capture next non-comment sibling: c');
console.log('4. Result: a, middle (contains forward and c)');