import { StmlParser } from './src/parser';
import { TokenType } from './src/tokenizer';

const stml = `<forward (> <) backward >`;

// Track all elements
const elements: any[] = [];

// Custom parser to track element creation and children
class DebugParser extends StmlParser {
  private parseForwardCaptureElement(): any {
    const result = super.parseForwardCaptureElement();
    console.log(`Created forward capture element: ${result.tagName}`);
    elements.push(result);
    
    // Monkey-patch to track children additions
    const originalPush = result.children.push;
    result.children.push = function(...args: any[]) {
      console.log(`  -> Adding child to ${result.tagName}: ${args[0]?.tagName || args[0]?.content || args[0]?.type}`);
      return originalPush.apply(this, args);
    };
    
    return result;
  }
  
  private parseBackwardCaptureElement(): any {
    const result = super.parseBackwardCaptureElement();
    console.log(`Created backward capture element: ${result.tagName}`);
    elements.push(result);
    return result;
  }
}

const parser = new DebugParser(stml);
const doc = parser.parse();

console.log('\nFinal element states:');
elements.forEach(el => {
  console.log(`${el.tagName}: ${el.children.length} children, __forwardCapture=${el.__forwardCapture}`);
});