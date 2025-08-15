import { TokenType, Tokenizer } from './tokenizer';
import type { Token } from './tokenizer';
import { NodeType } from './types';
import type {
  DocumentNode,
  ElementNode,
  TextNode,
  CommentNode,
  CDataNode,
  ProcessingInstructionNode,
  DocTypeNode,
  AnyStmlNode
} from './types';

export class StmlParser {
  private tokens: Token[];
  private position: number = 0;

  constructor(input: string) {
    const tokenizer = new Tokenizer(input);
    this.tokens = tokenizer.tokenize();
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
    const element: ElementNode = {
      type: NodeType.Element,
      tagName: openTag.value,
      attributes: openTag.attributes || new Map(),
      children: []
    };

    const [localName, prefix] = this.parseQName(openTag.value);
    element.tagName = localName;
    if (prefix) {
      element.namespacePrefix = prefix;
    }

    while (this.peek().type !== TokenType.CloseTag && this.peek().type !== TokenType.EOF) {
      const child = this.parseNode();
      if (child) {
        child.parent = element;
        element.children.push(child);
      }
    }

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
    const [localName, prefix] = this.parseQName(tag.value);
    
    const element: ElementNode = {
      type: NodeType.Element,
      tagName: localName,
      attributes: tag.attributes || new Map(),
      children: []
    };

    if (prefix) {
      element.namespacePrefix = prefix;
    }

    return element;
  }

  private parseText(): TextNode | null {
    const token = this.expect(TokenType.Text);
    const trimmed = token.value.trim();
    
    if (trimmed.length === 0) {
      return null;
    }

    return {
      type: NodeType.Text,
      content: token.value
    };
  }

  private parseComment(): CommentNode {
    const token = this.expect(TokenType.Comment);
    return {
      type: NodeType.Comment,
      content: token.value
    };
  }

  private parseCData(): CDataNode {
    const token = this.expect(TokenType.CData);
    return {
      type: NodeType.CData,
      content: token.value
    };
  }

  private parseProcessingInstruction(): ProcessingInstructionNode {
    const token = this.expect(TokenType.ProcessingInstruction);
    const parts = token.value.split(/\s+/, 2);
    
    return {
      type: NodeType.ProcessingInstruction,
      target: parts[0] || '',
      data: parts[1] || ''
    };
  }

  private parseDocType(): DocTypeNode {
    const token = this.expect(TokenType.DocType);
    return {
      type: NodeType.DocType,
      declaration: token.value
    };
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
      case TokenType.SelfClosingTag:
        return this.parseSelfClosingElement();
      case TokenType.Text:
        return this.parseText();
      case TokenType.Comment:
        return this.parseComment();
      case TokenType.CData:
        return this.parseCData();
      case TokenType.ProcessingInstruction:
        return this.parseProcessingInstruction();
      case TokenType.DocType:
        return this.parseDocType();
      case TokenType.EOF:
        return null;
      default:
        throw new Error(
          `Unexpected token type: ${token.type} at line ${token.line}, column ${token.column}`
        );
    }
  }

  public parse(): DocumentNode {
    const document: DocumentNode = {
      type: NodeType.Document,
      children: []
    };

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

    return document;
  }
}