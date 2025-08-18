import { TokenType, Tokenizer } from './tokenizer';
import type { Token } from './tokenizer';
import { NodeType } from './types';
import type {
  DocumentNode,
  ElementNode,
  TextNode,
  CommentNode,
  ProcessingInstructionNode,
  DocTypeNode,
  TransclusionNode,
  AnyStmlNode
} from './types';

export class StmlParser {
  private tokens: Token[];
  private position: number = 0;
  private preserveCaptureOperators: boolean = false;
  private originalInput: string;

  constructor(input: string, options?: { preserveCaptureOperators?: boolean }) {
    this.originalInput = input;
    const tokenizer = new Tokenizer(input);
    this.tokens = tokenizer.tokenize();
    this.preserveCaptureOperators = options?.preserveCaptureOperators ?? false;
  }

  private peek(): Token {
    return this.tokens[this.position] || { type: TokenType.EOF, value: '', position: 0, line: 0, column: 0 };
  }

  private consume(): Token {
    return this.tokens[this.position++] || { type: TokenType.EOF, value: '', position: 0, line: 0, column: 0 };
  }

  private expect(type: TokenType): Token {
    const token = this.consume();
    if (token.type !== type) {
      throw new Error(
        `Expected ${type} but got ${token.type} at line ${token.line}, column ${token.column}`
      );
    }
    return token;
  }

  private parseElement(): ElementNode {
    const openTag = this.expect(TokenType.OpenTag);
    
    // Check if this is a fragment tag
    const isFragment = openTag.value.startsWith('#');
    const fragmentId = isFragment ? openTag.value.substring(1) : undefined;
    
    const element: ElementNode = {
      type: NodeType.Element,
      tagName: isFragment ? '#' : openTag.value,
      attributes: openTag.attributes || new Map(),
      children: [],
      isFragment,
      fragmentId: fragmentId || undefined,
      position: {
        start: openTag.position,
        end: openTag.position  // Will be updated when we find close tag
      }
    };

    if (!isFragment) {
      const [localName, prefix] = this.parseQName(openTag.value);
      element.tagName = localName;
      if (prefix) {
        element.namespacePrefix = prefix;
      }
      
      // Only tags with ! suffix are raw content
      // Regular pre, script, and style tags use smart whitespace trimming
    }

    while (this.peek().type !== TokenType.CloseTag && this.peek().type !== TokenType.EOF) {
      // For raw content elements, handle text specially to preserve whitespace
      if (element.isRawContent && this.peek().type === TokenType.Text) {
        const textToken = this.consume();
        const textNode: TextNode = {
          type: NodeType.Text,
          content: textToken.value  // Preserve exactly as-is for raw content
        };
        textNode.parent = element;
        element.children.push(textNode);
      } else {
        const child = this.parseNode();
        if (child) {
          child.parent = element;
          element.children.push(child);
        }
      }
    }

    const closeTag = this.expect(TokenType.CloseTag);
    // For fragments, we just check that it's a fragment close tag
    const expectedClose = isFragment ? '#' : openTag.value;
    if (closeTag.value !== expectedClose) {
      throw new Error(
        `Mismatched tags: expected </${openTag.value}> but got </${closeTag.value}> at line ${closeTag.line}, column ${closeTag.column}`
      );
    }

    // Update element's end position
    if (element.position && closeTag.endPosition) {
      element.position.end = closeTag.endPosition;
    }

    return element;
  }

  private parseRawElement(): ElementNode {
    const openTag = this.expect(TokenType.RawOpenTag);
    const element: ElementNode = {
      type: NodeType.Element,
      tagName: openTag.value,
      attributes: openTag.attributes || new Map(),
      children: [],
      isRawContent: true,
      position: {
        start: openTag.position,
        end: openTag.position  // Will be updated when we find close tag
      }
    };

    const [localName, prefix] = this.parseQName(openTag.value);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }

    // Check if this raw tag has captured content from forward capture
    if ((openTag as any).capturedContent !== undefined) {
      // This is a raw tag with forward capture (e.g., <tag! (>)
      // Mark it as a forward capture element when preserving operators
      if (this.preserveCaptureOperators) {
        element.captureDirection = 'forward';
        element.captureCount = (openTag as any).captureCount || 1;
        // Don't add the captured content as a child, leave it as a sibling
        // The tokenizer has already consumed it, but we need to add it back
        // Actually, the content will be the next token since we're preserving
      } else {
        // Use the captured content directly as a child
        const textNode: TextNode = {
          type: NodeType.Text,
          content: (openTag as any).capturedContent
        };
        textNode.parent = element;
        element.children.push(textNode);
      }
      
      // No closing tag needed for forward capture raw tags
      return element;
    }

    // The next token should be the raw content as text
    if (this.peek().type === TokenType.Text) {
      const textToken = this.consume();
      // For raw content, preserve the text exactly as-is, no trimming!
      const content = textToken.value;
      
      // Only skip if truly empty (not just whitespace - raw content preserves whitespace)
      if (content.length > 0) {
        const textNode: TextNode = {
          type: NodeType.Text,
          content: content
        };
        textNode.parent = element;
        element.children.push(textNode);
      }
    }

    // Expect the closing tag
    const closeTag = this.expect(TokenType.CloseTag);
    if (closeTag.value !== openTag.value) {
      throw new Error(
        `Mismatched tags: expected </${openTag.value}> but got </${closeTag.value}> at line ${closeTag.line}, column ${closeTag.column}`
      );
    }

    return element;
  }

  private parseSelfClosingElement(): ElementNode {
    const tag = this.expect(TokenType.SelfClosingTag);
    
    // Check if this is a fragment tag
    const isFragment = tag.value.startsWith('#');
    const fragmentId = isFragment ? tag.value.substring(1) : undefined;
    
    const element: ElementNode = {
      type: NodeType.Element,
      tagName: isFragment ? '#' : tag.value,
      attributes: tag.attributes || new Map(),
      children: [],
      isFragment,
      fragmentId: fragmentId || undefined
    };

    if (!isFragment) {
      const [localName, prefix] = this.parseQName(tag.value);
      element.tagName = localName;
      if (prefix) {
        element.namespacePrefix = prefix;
      }
    }

    return element;
  }

  private smartTrimWhitespace(text: string): string {
    // If single line or no newlines, just trim
    if (!text.includes('\n')) {
      return text.trim();
    }
    
    // Split into lines
    const lines = text.split('\n');
    
    // Remove leading empty lines
    while (lines.length > 0 && lines[0]?.trim() === '') {
      lines.shift();
    }
    
    // Remove trailing empty lines
    while (lines.length > 0 && lines[lines.length - 1]?.trim() === '') {
      lines.pop();
    }
    
    if (lines.length === 0) {
      return '';
    }
    
    // Find minimum indentation (excluding empty lines)
    let minIndent = Infinity;
    for (const line of lines) {
      if (line.length > 0 && line.trim() !== '') {
        // Count leading whitespace
        const match = line.match(/^[ \t]*/);
        const leadingSpaces = match ? match[0].length : 0;
        minIndent = Math.min(minIndent, leadingSpaces);
      }
    }
    
    // If no non-empty lines found, return empty
    if (minIndent === Infinity) {
      return '';
    }
    
    // Remove the minimum indentation from all lines
    const dedented = lines.map(line => {
      // Keep empty lines as empty
      if (line.trim() === '') {
        return '';
      }
      // Remove the common indentation
      return line.substring(minIndent);
    });
    
    return dedented.join('\n');
  }

  private parseText(): TextNode | null {
    const token = this.expect(TokenType.Text);
    
    // Don't apply smart trimming to single-line text or text without leading/trailing newlines
    // Only apply it when the text appears to be intentionally multiline
    let content = token.value;
    
    // Check if this looks like intentionally formatted multiline content
    // Apply smart trim if it looks like block-level content with indentation
    if (content.includes('\n') && (content.startsWith('\n') || content.startsWith(' ') || content.startsWith('\t'))) {
      // This looks like block-level content that should be dedented
      content = this.smartTrimWhitespace(content);
    } else {
      // For inline text (no newlines or doesn't start with whitespace), preserve as-is
      content = token.value;
    }
    
    // Skip entirely empty text nodes (but only if they're truly empty after trimming)
    if (content.trim().length === 0) {
      return null;
    }

    const textNode: TextNode = {
      type: NodeType.Text,
      content
    };
    
    if (token.position !== undefined && token.endPosition !== undefined) {
      textNode.position = {
        start: token.position,
        end: token.endPosition
      };
    }
    
    return textNode;
  }

  private parseComment(): CommentNode {
    const token = this.expect(TokenType.Comment);
    const node: CommentNode = {
      type: NodeType.Comment,
      content: token.value
    };
    if (token.position !== undefined && token.endPosition !== undefined) {
      node.position = {
        start: token.position,
        end: token.endPosition
      };
    }
    return node;
  }


  private parseProcessingInstruction(): ProcessingInstructionNode {
    const token = this.expect(TokenType.ProcessingInstruction);
    // Split only on first whitespace to separate target from data
    const firstSpaceIndex = token.value.search(/\s/);
    
    let target: string;
    let data: string;
    
    if (firstSpaceIndex === -1) {
      // No space, entire value is the target
      target = token.value;
      data = '';
    } else {
      target = token.value.substring(0, firstSpaceIndex);
      data = token.value.substring(firstSpaceIndex + 1).trim();
    }
    
    const node: ProcessingInstructionNode = {
      type: NodeType.ProcessingInstruction,
      target,
      data
    };
    if (token.position !== undefined && token.endPosition !== undefined) {
      node.position = {
        start: token.position,
        end: token.endPosition
      };
    }
    return node;
  }

  private parseDocType(): DocTypeNode {
    const token = this.expect(TokenType.DocType);
    const node: DocTypeNode = {
      type: NodeType.DocType,
      declaration: token.value
    };
    if (token.position !== undefined && token.endPosition !== undefined) {
      node.position = {
        start: token.position,
        end: token.endPosition
      };
    }
    return node;
  }

  private parseQName(name: string): [string, string | undefined] {
    const parts = name.split(':');
    if (parts.length === 1) {
      return [parts[0] || '', undefined];
    } else if (parts.length === 2) {
      return [parts[1] || '', parts[0]];
    } else {
      throw new Error(`Invalid qualified name: ${name}`);
    }
  }

  private parseNode(): AnyStmlNode | null {
    const token = this.peek();

    switch (token.type) {
      case TokenType.OpenTag:
        return this.parseElement();
      case TokenType.RawOpenTag:
        return this.parseRawElement();
      case TokenType.SelfClosingTag:
        return this.parseSelfClosingElement();
      case TokenType.ForwardCaptureTag:
        return this.parseForwardCaptureElement();
      case TokenType.BackwardCaptureTag:
        return this.parseBackwardCaptureElement();
      case TokenType.SandwichTag:
        return this.parseSandwichElement();
      case TokenType.Text:
        return this.parseText();
      case TokenType.Comment:
        return this.parseComment();
      case TokenType.ProcessingInstruction:
        return this.parseProcessingInstruction();
      case TokenType.DocType:
        return this.parseDocType();
      case TokenType.Transclusion:
        return this.parseTransclusion();
      case TokenType.EOF:
        return null;
      default:
        throw new Error(
          `Unexpected token type: ${token.type} at line ${token.line}, column ${token.column}`
        );
    }
  }

  private parseTransclusion(): TransclusionNode {
    const token = this.expect(TokenType.Transclusion);
    const node: TransclusionNode = {
      type: NodeType.Transclusion,
      selector: token.value
    };
    if (token.position !== undefined && token.endPosition !== undefined) {
      node.position = {
        start: token.position,
        end: token.endPosition
      };
    }
    return node;
  }

  private parseForwardCaptureElement(): ElementNode {
    const token = this.expect(TokenType.ForwardCaptureTag);
    
    // Extract base name (remove ! suffix if present)
    const tagName = token.value.endsWith('!') ? token.value.slice(0, -1) : token.value;
    const isRawContent = token.value.endsWith('!');
    
    const element: ElementNode = {
      type: NodeType.Element,
      tagName,
      attributes: token.attributes || new Map(),
      children: [],
      isRawContent,
      captureDirection: 'forward',
      captureCount: token.captureCount,
      position: token.position !== undefined && token.endPosition !== undefined ? {
        start: token.position,
        end: token.endPosition
      } : undefined
    } as ElementNode;
    
    // Only mark for post-processing if we're not preserving capture operators
    if (!this.preserveCaptureOperators) {
      (element as any).__forwardCapture = token.captureCount;
    }
    
    const [localName, prefix] = this.parseQName(tagName);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }
    
    return element;
  }

  private parseBackwardCaptureElement(): ElementNode {
    const token = this.expect(TokenType.BackwardCaptureTag);
    
    const element: ElementNode = {
      type: NodeType.Element,
      tagName: token.value,
      attributes: token.attributes || new Map(),
      children: [],
      captureDirection: 'backward',
      captureCount: token.captureCount,
      position: token.position !== undefined && token.endPosition !== undefined ? {
        start: token.position,
        end: token.endPosition
      } : undefined
    };
    
    // Only mark for post-processing if we're not preserving capture operators
    if (!this.preserveCaptureOperators) {
      (element as any).__backwardCapture = token.captureCount;
    }
    
    const [localName, prefix] = this.parseQName(token.value);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }
    
    return element;
  }

  private parseSandwichElement(): ElementNode {
    const token = this.expect(TokenType.SandwichTag);
    
    const element: ElementNode = {
      type: NodeType.Element,
      tagName: token.value,
      attributes: token.attributes || new Map(),
      children: [],
      captureDirection: 'sandwich',
      position: token.position !== undefined && token.endPosition !== undefined ? {
        start: token.position,
        end: token.endPosition
      } : undefined
    };
    
    // Only mark for post-processing if we're not preserving capture operators
    if (!this.preserveCaptureOperators) {
      (element as any).__sandwichCapture = true;
    }
    
    const [localName, prefix] = this.parseQName(token.value);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }
    
    return element;
  }

  public parse(): DocumentNode {
    const document: DocumentNode = {
      type: NodeType.Document,
      children: []
    };
    
    // Attach original input for originalMarkup() utility
    (document as any).__originalInput = this.originalInput;

    while (this.peek().type !== TokenType.EOF) {
      const node = this.parseNode();
      if (node) {
        node.parent = document;
        document.children.push(node);

        if (node.type === NodeType.DocType && !document.docType) {
          document.docType = node as DocTypeNode;
        } else if (node.type === NodeType.Element && !document.rootElement) {
          document.rootElement = node as ElementNode;
        }
      }
    }

    // Apply capture operator post-processing only if we're not preserving them
    if (!this.preserveCaptureOperators) {
      const { processCaptureOperators } = require('./capture-parser');
      const processedDocument = processCaptureOperators(document) as DocumentNode;
      
      // Update rootElement to point to the processed version
      processedDocument.rootElement = undefined;
      for (const node of processedDocument.children) {
        if (node.type === NodeType.Element && !processedDocument.rootElement) {
          processedDocument.rootElement = node as ElementNode;
          break;
        }
      }
      
      return processedDocument;
    }
    
    return document;
  }
}