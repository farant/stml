export enum TokenType {
  OpenTag = 'OpenTag',
  CloseTag = 'CloseTag',
  SelfClosingTag = 'SelfClosingTag',
  Text = 'Text',
  Attribute = 'Attribute',
  Comment = 'Comment',
  CData = 'CData',
  ProcessingInstruction = 'ProcessingInstruction',
  DocType = 'DocType',
  EOF = 'EOF'
}

export interface Token {
  type: TokenType;
  value: string;
  position: number;
  line: number;
  column: number;
  attributes?: Map<string, string>;
}

export class Tokenizer {
  private input: string;
  private position: number = 0;
  private line: number = 1;
  private column: number = 1;

  constructor(input: string) {
    this.input = input;
  }

  private peek(offset: number = 0): string {
    return this.input[this.position + offset] || '';
  }

  private advance(count: number = 1): void {
    for (let i = 0; i < count; i++) {
      if (this.input[this.position] === '\n') {
        this.line++;
        this.column = 1;
      } else {
        this.column++;
      }
      this.position++;
    }
  }

  private consume(count: number = 1): string {
    const result = this.input.substring(this.position, this.position + count);
    this.advance(count);
    return result;
  }

  private consumeWhile(predicate: (char: string) => boolean): string {
    let result = '';
    while (this.position < this.input.length && predicate(this.peek())) {
      result += this.consume();
    }
    return result;
  }

  private skipWhitespace(): void {
    this.consumeWhile(char => /\s/.test(char));
  }

  private isNameStartChar(char: string): boolean {
    return /[a-zA-Z_:]/.test(char);
  }

  private isNameChar(char: string): boolean {
    return /[a-zA-Z0-9_:.-]/.test(char);
  }

  private parseName(): string {
    if (!this.isNameStartChar(this.peek())) {
      throw new Error(`Invalid name start character at line ${this.line}, column ${this.column}`);
    }
    return this.consumeWhile(char => this.isNameChar(char));
  }

  private parseAttributeValue(): string {
    const quote = this.peek();
    if (quote !== '"' && quote !== "'") {
      throw new Error(`Expected quote at line ${this.line}, column ${this.column}`);
    }
    this.consume();
    const value = this.consumeWhile(char => char !== quote);
    this.consume();
    return value;
  }

  private parseAttributes(): Map<string, string> {
    const attributes = new Map<string, string>();
    
    while (this.position < this.input.length) {
      this.skipWhitespace();
      
      if (this.peek() === '>' || (this.peek() === '/' && this.peek(1) === '>')) {
        break;
      }
      
      const name = this.parseName();
      this.skipWhitespace();
      
      if (this.peek() !== '=') {
        attributes.set(name, '');
        continue;
      }
      
      this.consume();
      this.skipWhitespace();
      const value = this.parseAttributeValue();
      attributes.set(name, value);
    }
    
    return attributes;
  }

  private parseComment(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    this.consume(4);
    
    let value = '';
    while (this.position < this.input.length) {
      if (this.peek() === '-' && this.peek(1) === '-' && this.peek(2) === '>') {
        this.consume(3);
        break;
      }
      value += this.consume();
    }
    
    return {
      type: TokenType.Comment,
      value,
      position: start,
      line: startLine,
      column: startColumn
    };
  }

  private parseCData(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    this.consume(9);
    
    let value = '';
    while (this.position < this.input.length) {
      if (this.peek() === ']' && this.peek(1) === ']' && this.peek(2) === '>') {
        this.consume(3);
        break;
      }
      value += this.consume();
    }
    
    return {
      type: TokenType.CData,
      value,
      position: start,
      line: startLine,
      column: startColumn
    };
  }

  private parseProcessingInstruction(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    this.consume(2);
    
    const target = this.parseName();
    this.skipWhitespace();
    
    let data = '';
    while (this.position < this.input.length) {
      if (this.peek() === '?' && this.peek(1) === '>') {
        this.consume(2);
        break;
      }
      data += this.consume();
    }
    
    return {
      type: TokenType.ProcessingInstruction,
      value: target + (data ? ' ' + data : ''),
      position: start,
      line: startLine,
      column: startColumn
    };
  }

  private parseDocType(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    this.consume(9);
    
    let depth = 1;
    let value = '';
    while (this.position < this.input.length && depth > 0) {
      const char = this.consume();
      value += char;
      if (char === '<') depth++;
      if (char === '>') depth--;
    }
    
    return {
      type: TokenType.DocType,
      value: value.slice(0, -1).trim(),
      position: start,
      line: startLine,
      column: startColumn
    };
  }

  private parseTag(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    this.consume();
    
    if (this.peek() === '/') {
      this.consume();
      const name = this.parseName();
      this.skipWhitespace();
      if (this.peek() !== '>') {
        throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
      }
      this.consume();
      
      return {
        type: TokenType.CloseTag,
        value: name,
        position: start,
        line: startLine,
        column: startColumn
      };
    }
    
    const name = this.parseName();
    this.skipWhitespace();
    const attributes = this.parseAttributes();
    this.skipWhitespace();
    
    if (this.peek() === '/' && this.peek(1) === '>') {
      this.consume(2);
      return {
        type: TokenType.SelfClosingTag,
        value: name,
        position: start,
        line: startLine,
        column: startColumn,
        attributes
      };
    }
    
    if (this.peek() !== '>') {
      throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
    }
    this.consume();
    
    return {
      type: TokenType.OpenTag,
      value: name,
      position: start,
      line: startLine,
      column: startColumn,
      attributes
    };
  }

  private parseText(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    const text = this.consumeWhile(char => char !== '<');
    
    return {
      type: TokenType.Text,
      value: text,
      position: start,
      line: startLine,
      column: startColumn
    };
  }

  public nextToken(): Token {
    this.skipWhitespace();
    
    if (this.position >= this.input.length) {
      return {
        type: TokenType.EOF,
        value: '',
        position: this.position,
        line: this.line,
        column: this.column
      };
    }
    
    if (this.peek() === '<') {
      if (this.peek(1) === '!' && this.peek(2) === '-' && this.peek(3) === '-') {
        return this.parseComment();
      }
      
      if (this.input.substring(this.position, this.position + 9) === '<![CDATA[') {
        return this.parseCData();
      }
      
      if (this.peek(1) === '?') {
        return this.parseProcessingInstruction();
      }
      
      if (this.input.substring(this.position, this.position + 9).toUpperCase() === '<!DOCTYPE') {
        return this.parseDocType();
      }
      
      return this.parseTag();
    }
    
    return this.parseText();
  }

  public tokenize(): Token[] {
    const tokens: Token[] = [];
    let token: Token;
    
    do {
      token = this.nextToken();
      tokens.push(token);
    } while (token.type !== TokenType.EOF);
    
    return tokens;
  }
}