import { StmlParser } from './src/parser';
import { TokenType } from './src/tokenizer';

const stml = `<forward (> <) backward >`;

// Custom parser to trace which parse method is called
class DebugParser extends StmlParser {
  private parseElement(): any {
    console.log('parseElement called');
    return super.parseElement();
  }
  
  private parseForwardCaptureElement(): any {
    console.log('parseForwardCaptureElement called');
    return super.parseForwardCaptureElement();
  }
  
  private parseBackwardCaptureElement(): any {
    console.log('parseBackwardCaptureElement called');
    return super.parseBackwardCaptureElement();
  }
  
  parseNode(): any {
    const token = (this as any).peek();
    console.log(`\nparseNode: token type = ${token.type}, value = "${token.value}"`);
    
    if (token.type === TokenType.ForwardCaptureTag) {
      console.log('  -> Will call parseForwardCaptureElement');
    } else if (token.type === TokenType.BackwardCaptureTag) {
      console.log('  -> Will call parseBackwardCaptureElement');
    } else if (token.type === TokenType.OpenTag) {
      console.log('  -> Will call parseElement');
    }
    
    return super.parseNode();
  }
}

const parser = new DebugParser(stml);
const doc = parser.parse();