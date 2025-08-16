import { Tokenizer, TokenType } from './src/tokenizer';
import { StmlParser } from './src/parser';

const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;

// Custom parser to trace steps
class DebugParser extends StmlParser {
  private depth = 0;
  
  parseNode(): any {
    const token = (this as any).peek();
    const indent = '  '.repeat(this.depth);
    console.log(`${indent}Parsing ${token.type}: "${token.value}"`);
    this.depth++;
    const result = super.parseNode();
    this.depth--;
    return result;
  }
}

const parser = new DebugParser(stml);
const doc = parser.parse();

console.log('\nParsed structure:');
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