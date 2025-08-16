import { StmlParser } from './src/parser';

const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;

// Custom parser to trace steps
class DebugParser extends StmlParser {
  parse(): any {
    const document: any = {
      type: 'Document',
      children: []
    };

    let iteration = 0;
    while ((this as any).peek().type !== 'EOF') {
      iteration++;
      const token = (this as any).peek();
      console.log(`\nIteration ${iteration}: About to parse ${token.type}: "${token.value}"`);
      console.log(`Current document children: ${document.children.length}`);
      
      const node = (this as any).parseNode();
      if (node) {
        console.log(`  Parsed node type: ${node.type}, tagName: ${node.tagName || 'N/A'}`);
        console.log(`  Node has ${node.children ? node.children.length : 0} children`);
        node.parent = document;
        document.children.push(node);
        console.log(`  Added to document. Document now has ${document.children.length} children`);
      }
    }

    // Skip capture processing for debugging
    return document;
  }
}

const parser = new DebugParser(stml);
const doc = parser.parse();

console.log('\n\nFinal parsed structure:');
function inspect(node: any, indent = 0) {
  const spaces = '  '.repeat(indent);
  if (node.type === 'Document') {
    console.log(spaces + 'Document:');
    node.children.forEach((c: any) => inspect(c, indent + 1));
  } else if (node.type === 'Element') {
    console.log(spaces + `Element: ${node.tagName}`);
    if (node.children) {
      node.children.forEach((c: any) => inspect(c, indent + 1));
    }
  } else if (node.type === 'Text') {
    console.log(spaces + `Text: "${node.content}"`);
  }
}
inspect(doc);