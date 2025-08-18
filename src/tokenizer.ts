export enum TokenType {
  OpenTag = 'OpenTag',
  CloseTag = 'CloseTag',
  SelfClosingTag = 'SelfClosingTag',
  RawOpenTag = 'RawOpenTag',  // Tag with ! suffix for raw content
  Text = 'Text',
  Attribute = 'Attribute',
  Comment = 'Comment',
  ProcessingInstruction = 'ProcessingInstruction',
  DocType = 'DocType',
  Transclusion = 'Transclusion',  // <<selector>> tag
  ForwardCaptureTag = 'ForwardCaptureTag',  // <tag (> syntax
  BackwardCaptureTag = 'BackwardCaptureTag',  // <) tag > syntax
  SandwichTag = 'SandwichTag',  // <= tag => syntax
  EOF = 'EOF'
}

export interface Token {
  type: TokenType;
  value: string;
  position: number;     // start position in original string
  endPosition?: number;  // end position in original string
  line: number;
  column: number;
  endLine?: number;      // end line number
  endColumn?: number;    // end column number
  attributes?: Map<string, string>;
  captureCount?: number;  // Number of parens for forward/backward capture
}

export class Tokenizer {
  private input: string;
  private position: number = 0;
  private line: number = 1;
  private column: number = 1;
  private inRawContent: boolean = false;
  private rawContentTag: string = '';

  constructor(input: string) {
    this.input = input;
  }

  private createToken(type: TokenType, value: string, start: number, startLine: number, startColumn: number, attributes?: Map<string, string>, captureCount?: number): Token {
    const token: Token = {
      type,
      value,
      position: start,
      endPosition: this.position,
      line: startLine,
      column: startColumn,
      endLine: this.line,
      endColumn: this.column
    };
    if (attributes) token.attributes = attributes;
    if (captureCount) token.captureCount = captureCount;
    return token;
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
      
      // Stop at closing tags or capture operators
      if (this.peek() === '>' || 
          (this.peek() === '/' && this.peek(1) === '>') ||
          this.peek() === '(') {  // Stop at forward capture operator
        break;
      }
      
      // Also check if this looks like an attribute name
      // But only break silently for capture operators
      if (!this.isNameStartChar(this.peek())) {
        // If it's not a capture operator, this is an error that parseName will catch
        if (this.peek() !== '(') {
          // Let parseName throw the error
          const name = this.parseName();
        }
        break;
      }
      
      const name = this.parseName();
      this.skipWhitespace();
      
      if (this.peek() !== '=') {
        // Boolean attribute - set value to 'true'
        attributes.set(name, 'true');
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
      endPosition: this.position,
      line: startLine,
      column: startColumn,
      endLine: this.line,
      endColumn: this.column
    };
  }

  private parseTransclusion(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    this.consume(2); // Consume <<
    
    let selector = '';
    while (this.position < this.input.length) {
      if (this.peek() === '>' && this.peek(1) === '>') {
        this.consume(2); // Consume >>
        break;
      }
      selector += this.consume();
    }
    
    return this.createToken(
      TokenType.Transclusion,
      selector.trim(),
      start,
      startLine,
      startColumn
    );
  }

  private parseTag(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    this.consume(); // Consume '<'
    
    // Check for sandwich capture <= tag =>
    if (this.peek() === '=') {
      this.consume(); // Consume '='
      this.skipWhitespace();
      const name = this.parseName();
      this.skipWhitespace();
      
      if (this.peek() !== '=' || this.peek(1) !== '>') {
        throw new Error(`Expected '=>' for sandwich tag at line ${this.line}, column ${this.column}`);
      }
      this.consume(2); // Consume '=>'
      
      return this.createToken(
        TokenType.SandwichTag,
        name,
        start,
        startLine,
        startColumn
      );
    }
    
    // Check for backward capture <) tag >
    if (this.peek() === ')') {
      let captureCount = 0;
      while (this.peek() === ')') {
        captureCount++;
        this.consume();
      }
      
      this.skipWhitespace();
      const name = this.parseName();
      this.skipWhitespace();
      
      if (this.peek() !== '>') {
        throw new Error(`Expected '>' for backward capture tag at line ${this.line}, column ${this.column}`);
      }
      this.consume();
      
      return this.createToken(
        TokenType.BackwardCaptureTag,
        name,
        start,
        startLine,
        startColumn,
        undefined,
        captureCount
      );
    }
    
    if (this.peek() === '/') {
      this.consume();
      
      // Check for closing fragment tag </#> or </#id>
      if (this.peek() === '#') {
        this.consume();
        // Fragment closing tag - just consume until >
        this.skipWhitespace();
        if (this.peek() !== '>') {
          throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
        }
        this.consume();
        
        return this.createToken(
          TokenType.CloseTag,
          '#',
          start,
          startLine,
          startColumn
        );
      }
      
      const name = this.parseName();
      // Handle ! in closing tags for raw content
      if (this.peek() === '!') {
        this.consume();
      }
      this.skipWhitespace();
      if (this.peek() !== '>') {
        throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
      }
      this.consume();
      
      return this.createToken(
        TokenType.CloseTag,
        name,
        start,
        startLine,
        startColumn
      );
    }
    
    // Check for fragment tag <#> or <#id>
    if (this.peek() === '#') {
      this.consume();
      
      // Check if there's an ID or if it's anonymous
      let fragmentId = '';
      if (this.peek() !== '>' && this.peek() !== ' ' && this.peek() !== '\t' && this.peek() !== '\n' && this.peek() !== '\r') {
        // Parse the fragment ID
        fragmentId = this.consumeWhile(char => /[a-zA-Z0-9_-]/.test(char));
      }
      
      this.skipWhitespace();
      const attributes = this.parseAttributes();
      this.skipWhitespace();
      
      if (this.peek() === '/' && this.peek(1) === '>') {
        this.consume(2);
        return this.createToken(
          TokenType.SelfClosingTag,
          '#' + fragmentId,
          start,
          startLine,
          startColumn,
          attributes
        );
      }
      
      if (this.peek() !== '>') {
        throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
      }
      this.consume();
      
      return this.createToken(
        TokenType.OpenTag,
        '#' + fragmentId,
        start,
        startLine,
        startColumn,
        attributes
      );
    }
    
    const name = this.parseName();
    
    // Check for ! suffix indicating raw content
    let isRawContent = false;
    if (this.peek() === '!') {
      isRawContent = true;
      this.consume();
    }
    
    this.skipWhitespace();
    
    // Parse attributes first
    let attributes = this.parseAttributes();
    this.skipWhitespace();
    
    // Check for forward capture after attributes
    let captureCount = 0;
    while (this.peek() === '(') {
      captureCount++;
      this.consume();
    }
    
    // Raw content tags with capture operators have special line-based behavior
    // Regular tags cannot use capture operators with raw content
    if (isRawContent && captureCount > 0) {
      // This is allowed - it will capture lines as literal text
      // The captureCount indicates how many lines to capture
    }
    
    // Check for self-closing tag
    if (captureCount === 0 && this.peek() === '/' && this.peek(1) === '>') {
      this.consume(2);
      return this.createToken(
        TokenType.SelfClosingTag,
        name + (isRawContent ? '!' : ''),
        start,
        startLine,
        startColumn,
        attributes
      );
    }
    
    if (this.peek() !== '>') {
      throw new Error(`Expected '>' at line ${this.line}, column ${this.column}`);
    }
    this.consume();
    
    if (captureCount > 0) {
      // Special handling for raw content tags with forward capture
      if (isRawContent) {
        // For raw tags with forward capture, we immediately capture lines after the >
        // This creates a RawOpenTag with the captured content
        const capturedLines: string[] = [];
        
        // Start from current position (right after >)
        // Check what's on the rest of the current line
        let lineStart = this.position;
        while (this.position < this.input.length && this.peek() !== '\n' && this.peek() !== '\r') {
          this.consume();
        }
        
        const firstLineContent = this.input.substring(lineStart, this.position);
        const firstLineIsEmpty = firstLineContent.trim() === '';
        
        if (!firstLineIsEmpty) {
          // If there's content on the same line, capture it
          capturedLines.push(firstLineContent);
          
          // Capture additional lines if needed
          for (let i = 1; i < captureCount && this.position < this.input.length; i++) {
            // Skip the line ending
            if (this.peek() === '\r' && this.peek(1) === '\n') {
              this.consume(2); // Windows line ending
            } else if (this.peek() === '\n' || this.peek() === '\r') {
              this.consume(); // Unix or old Mac line ending
            } else {
              break; // No more lines
            }
            
            // Capture the next line
            lineStart = this.position;
            while (this.position < this.input.length && this.peek() !== '\n' && this.peek() !== '\r') {
              this.consume();
            }
            capturedLines.push(this.input.substring(lineStart, this.position));
          }
        } else {
          // First line is empty/whitespace only, skip it and capture the next N lines
          // Skip the line ending after the empty line
          if (this.peek() === '\r' && this.peek(1) === '\n') {
            this.consume(2); // Windows line ending
          } else if (this.peek() === '\n' || this.peek() === '\r') {
            this.consume(); // Unix or old Mac line ending
          }
          
          // Capture the requested number of lines
          for (let i = 0; i < captureCount && this.position < this.input.length; i++) {
            if (i > 0) {
              // Skip line ending between lines
              if (this.peek() === '\r' && this.peek(1) === '\n') {
                this.consume(2);
              } else if (this.peek() === '\n' || this.peek() === '\r') {
                this.consume();
              } else {
                break;
              }
            }
            
            // Capture the line
            lineStart = this.position;
            while (this.position < this.input.length && this.peek() !== '\n' && this.peek() !== '\r') {
              this.consume();
            }
            capturedLines.push(this.input.substring(lineStart, this.position));
          }
          
          // Apply dedenting logic if we skipped the first line
          if (capturedLines.length > 0) {
            // Find minimum indentation (excluding empty lines)
            let minIndent = Infinity;
            for (const line of capturedLines) {
              if (line.trim()) { // Skip empty lines
                const match = line.match(/^(\s*)/);
                if (match && match[1]) {
                  minIndent = Math.min(minIndent, match[1].length);
                }
              }
            }
            
            // Remove the common indentation from all lines
            if (minIndent > 0 && minIndent < Infinity) {
              for (let i = 0; i < capturedLines.length; i++) {
                const line = capturedLines[i];
                if (line !== undefined) {
                  capturedLines[i] = line.substring(minIndent);
                }
              }
            }
          }
        }
        
        const token = this.createToken(
          TokenType.RawOpenTag,
          name,
          start,
          startLine,
          startColumn,
          attributes,
          captureCount
        );
        (token as any).capturedContent = capturedLines.join('\n');
        return token;
      }
      
      // Regular forward capture tag (non-raw)
      return this.createToken(
        TokenType.ForwardCaptureTag,
        name,
        start,
        startLine,
        startColumn,
        attributes,
        captureCount
      );
    }
    
    return this.createToken(
      isRawContent ? TokenType.RawOpenTag : TokenType.OpenTag,
      name,
      start,
      startLine,
      startColumn,
      attributes
    );
  }

  private parseText(): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    const text = this.consumeWhile(char => char !== '<');
    
    return this.createToken(
      TokenType.Text,
      text,
      start,
      startLine,
      startColumn
    );
  }

  private parseRawContent(tagName: string): Token {
    const start = this.position;
    const startLine = this.line;
    const startColumn = this.column;
    
    // Look for the closing tag (without ! suffix)
    const closePattern = `</${tagName}>`;
    const closeIndex = this.input.indexOf(closePattern, this.position);
    
    if (closeIndex === -1) {
      throw new Error(`Unclosed raw content tag: ${tagName}`);
    }
    
    // Capture everything until the closing tag
    const content = this.input.substring(this.position, closeIndex);
    this.position = closeIndex;
    
    // Update line and column tracking
    for (let i = 0; i < content.length; i++) {
      if (content[i] === '\n') {
        this.line++;
        this.column = 1;
      } else {
        this.column++;
      }
    }
    
    return this.createToken(
      TokenType.Text,
      content,
      start,
      startLine,
      startColumn
    );
  }

  public nextToken(): Token {
    // If we're in raw content mode, parse everything as raw text
    if (this.inRawContent) {
      // Check if we're at the closing tag
      if (this.peek() === '<' && this.peek(1) === '/' && 
          this.input.substring(this.position + 2, this.position + 2 + this.rawContentTag.length) === this.rawContentTag) {
        // Found closing tag, exit raw mode
        this.inRawContent = false;
        const closeTag = this.parseTag();
        this.rawContentTag = '';
        return closeTag;
      }
      
      // Otherwise, capture raw content
      return this.parseRawContent(this.rawContentTag);
    }
    
    // Don't skip whitespace here - preserve it for text content
    
    if (this.position >= this.input.length) {
      return this.createToken(
        TokenType.EOF,
        '',
        this.position,
        this.line,
        this.column
      );
    }
    
    if (this.peek() === '<') {
      // Check for transclusion <<selector>>
      if (this.peek(1) === '<') {
        return this.parseTransclusion();
      }
      
      if (this.peek(1) === '!' && this.peek(2) === '-' && this.peek(3) === '-') {
        return this.parseComment();
      }
      
      if (this.peek(1) === '?') {
        return this.parseProcessingInstruction();
      }
      
      if (this.input.substring(this.position, this.position + 9).toUpperCase() === '<!DOCTYPE') {
        return this.parseDocType();
      }
      
      const tag = this.parseTag();
      
      // Check if this is a raw content tag
      // But don't enter raw content mode if it has captured content (forward capture)
      const hasCaptured = (tag as any).capturedContent !== undefined;
      if (tag.type === TokenType.RawOpenTag && !hasCaptured) {
        this.inRawContent = true;
        this.rawContentTag = tag.value;
      }
      
      return tag;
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