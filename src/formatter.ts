import { NodeType } from './types';
import type { AnyStmlNode, ElementNode, TextNode } from './types';
import { escapeStml } from './utils';
import { generateUUID, generateNanoId, formatNanoId } from './uuid';

export interface FormatOptions {
  mode: 'stml' | 'xml';
  indent: number | string;  // Number of spaces or string like '\t'
  newline: string;          // '\n' or '\r\n'
  maxLineLength?: number;   // Wrap attributes if line too long
  preserveWhitespace?: boolean;  // Keep original whitespace in text
  compactSelfClosing?: boolean;  // Use <tag/> instead of <tag />
  sortAttributes?: boolean;  // Sort attributes alphabetically
  indentAttributes?: boolean;  // Put each attribute on new line if many
  attributeIndent?: number | string;  // Additional indent for attributes
}

export const DEFAULT_FORMAT_OPTIONS: FormatOptions = {
  mode: 'stml',
  indent: 2,
  newline: '\n',
  preserveWhitespace: false,
  compactSelfClosing: false,
  sortAttributes: false,
  indentAttributes: false,
};

export class StmlFormatter {
  private options: FormatOptions;
  private indentString: string;
  private attrIndentString: string;

  constructor(options: Partial<FormatOptions> = {}) {
    this.options = { ...DEFAULT_FORMAT_OPTIONS, ...options };
    
    // Convert indent to string
    if (typeof this.options.indent === 'number') {
      this.indentString = ' '.repeat(this.options.indent);
    } else {
      this.indentString = this.options.indent;
    }
    
    // Convert attribute indent to string
    if (this.options.attributeIndent) {
      if (typeof this.options.attributeIndent === 'number') {
        this.attrIndentString = ' '.repeat(this.options.attributeIndent);
      } else {
        this.attrIndentString = this.options.attributeIndent;
      }
    } else {
      this.attrIndentString = this.indentString;
    }
  }

  format(node: AnyStmlNode, depth: number = 0): string {
    if (node.type === NodeType.Document) {
      return this.formatChildren(node.children, depth);
    }
    return this.formatNode(node, depth);
  }

  private formatNode(node: AnyStmlNode, depth: number, previousNode?: AnyStmlNode, nextNode?: AnyStmlNode): string {
    const indent = this.indentString.repeat(depth);
    
    switch (node.type) {
      case NodeType.Document:
        return this.formatChildren(node.children, depth);
      
      case NodeType.Element:
        return this.formatElement(node, depth, previousNode, nextNode);
      
      case NodeType.Text:
        return this.formatText(node, depth);
      
      case NodeType.Comment:
        return this.formatComment(node.content, depth);
      
      case NodeType.ProcessingInstruction:
        return `${indent}<?${node.target}${node.data ? ' ' + node.data : ''}?>`;
      
      case NodeType.DocType:
        return `${indent}<!DOCTYPE ${node.declaration}>`;
      
      case NodeType.Transclusion: {
        // Add blank lines around transclusion tags
        // Add extra newline if there's any previous node
        const needsExtraLine = previousNode !== undefined;
        const prefix = needsExtraLine ? this.options.newline : '';
        return `${prefix}${indent}<<${node.selector}>>`;
      }
      
      default:
        return '';
    }
  }
  
  private formatChildren(children: AnyStmlNode[], depth: number, skipCaptureLogic: boolean = false): string {
    const formatted: string[] = [];
    let skipCount = 0;
    
    for (let i = 0; i < children.length; i++) {
      if (skipCount > 0) {
        skipCount--;
        continue;
      }
      
      const child = children[i];
      const previousNode = i > 0 ? children[i - 1] : undefined;
      const nextNode = i < children.length - 1 ? children[i + 1] : undefined;
      
      // Check if this is a capture element that will consume the next sibling(s)
      // But only if we're not already inside a capture context
      if (!skipCaptureLogic && child?.type === NodeType.Element) {
        const element = child as ElementNode;
        if ((element.captureDirection === 'forward' || element.captureDirection === 'sandwich') && 
            element.children.length === 0) {
          // Calculate how many siblings to skip based on capture count
          const captureCount = element.captureCount || 1;
          
          // For forward/sandwich capture, we need to skip the captured siblings
          // But also check if those siblings have their own captures
          let totalSkip = 0;
          let checkIndex = i + 1;
          let remainingCaptures = captureCount;
          
          while (remainingCaptures > 0 && checkIndex < children.length) {
            const siblingNode = children[checkIndex];
            totalSkip++;
            remainingCaptures--;
            
            // If this sibling also has forward capture, we need to skip its captures too
            if (siblingNode?.type === NodeType.Element) {
              const siblingElement = siblingNode as ElementNode;
              if (siblingElement.captureDirection === 'forward' && siblingElement.children.length === 0) {
                const siblingCaptureCount = siblingElement.captureCount || 1;
                // Skip the siblings that this element would capture
                for (let j = 0; j < siblingCaptureCount && checkIndex + 1 < children.length; j++) {
                  checkIndex++;
                  totalSkip++;
                }
              }
            }
            
            checkIndex++;
          }
          
          skipCount = totalSkip;
        }
      }
      
      const formattedChild = this.formatNode(child!, depth, previousNode, nextNode);
      if (formattedChild !== '') {
        formatted.push(formattedChild);
      }
    }
    
    return formatted.join(this.options.newline);
  }
  
  private formatCapturedContent(content: AnyStmlNode[], depth: number): string {
    // Format captured content directly without sibling skipping logic
    const formatted: string[] = [];
    
    for (let i = 0; i < content.length; i++) {
      const child = content[i];
      if (!child) continue;
      const previousNode = i > 0 ? content[i - 1] : undefined;
      const nextNode = i < content.length - 1 ? content[i + 1] : undefined;
      
      const formattedChild = this.formatNode(child, depth, previousNode, nextNode);
      if (formattedChild !== '') {
        formatted.push(formattedChild);
      }
    }
    
    return formatted.join(this.options.newline);
  }
  
  private isBlankLine(node: AnyStmlNode): boolean {
    return node.type === NodeType.Text && node.content.trim() === '';
  }
  
  private isSpecialElement(node: AnyStmlNode): boolean {
    // Fragments and transclusions are "special" elements that need blank lines around them
    if (node.type === NodeType.Transclusion) return true;
    if (node.type === NodeType.Element) {
      const element = node as ElementNode;
      return element.isFragment === true;
    }
    return false;
  }

  private formatElement(node: ElementNode, depth: number, previousNode?: AnyStmlNode, nextNode?: AnyStmlNode): string {
    const indent = this.indentString.repeat(depth);
    
    // Handle fragments with blank lines
    if (node.isFragment) {
      // Add extra newline if there's any previous node (to create blank line before fragment)
      const needsExtraLine = previousNode !== undefined;
      const prefix = needsExtraLine ? this.options.newline : '';
      return `${prefix}${this.formatFragment(node, depth)}`;
    }
    
    // Check if this regular element comes after a special element and needs extra spacing
    const needsExtraLine = previousNode && this.isSpecialElement(previousNode);
    const elementPrefix = needsExtraLine ? this.options.newline : '';
    
    // Handle capture operators ONLY in STML mode
    // XML mode should never show capture syntax
    if (this.options.mode === 'stml' && node.captureDirection && node.captureDirection !== 'none') {
      // Only show capture syntax if the structure indicates preserveCaptureOperators mode:
      // - Backward captures: always have no children, but only show if no backward flag
      // - Forward/sandwich: have no children but have siblings to capture
      
      // Check for processed backward capture (has __backwardCapture flag cleared)
      if (node.captureDirection === 'backward' && 
          node.children.length === 0 && 
          !(node as any).__backwardCapture) {
        // This is preserved mode (no processing flag)
        return this.formatCaptureElement(node, depth, previousNode, nextNode);
      }
      
      // Forward/sandwich in preserved mode: content is sibling, not child
      if ((node.captureDirection === 'forward' || node.captureDirection === 'sandwich') && 
          node.children.length === 0) {
        // Always format as capture operator when preserveCaptureOperators is true
        // This handles both empty captures and captures with siblings
        return this.formatCaptureElement(node, depth, previousNode, nextNode);
      }
      
      // Otherwise fall through to regular element formatting
    }
    
    // Build tag name
    const tagName = node.namespacePrefix 
      ? `${node.namespacePrefix}:${node.tagName}`
      : node.tagName;
    
    // Build opening tag with raw content marker (only in STML mode)
    const openTag = (node.isRawContent && this.options.mode === 'stml') ? `${tagName}!` : tagName;
    
    // Format attributes
    const attrs = this.formatAttributes(node, depth);
    
    // Handle self-closing tags
    if (node.children.length === 0) {
      const space = this.options.compactSelfClosing ? '' : ' ';
      return `${elementPrefix}${indent}<${openTag}${attrs}${space}/>`;
    }
    
    // Check if content is simple (text only, fits on one line)
    const isSimpleContent = this.isSimpleContent(node);
    
    if (isSimpleContent) {
      const content = this.formatInlineContent(node);
      return `${elementPrefix}${indent}<${openTag}${attrs}>${content}</${tagName}>`;
    }
    
    // Format children with indentation
    const children = this.formatChildren(node.children, depth + 1);
    
    return `${elementPrefix}${indent}<${openTag}${attrs}>${this.options.newline}${children}${this.options.newline}${indent}</${tagName}>`;
  }

  private formatCaptureElement(node: ElementNode, depth: number, previousNode?: AnyStmlNode, nextNode?: AnyStmlNode): string {
    const indent = this.indentString.repeat(depth);
    const tagName = `${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}${node.isRawContent ? '!' : ''}`;
    const attrs = this.formatAttributes(node, depth);
    const captureCount = node.captureCount || 1;
    
    switch (node.captureDirection) {
      case 'forward': {
        const captureOp = '('.repeat(captureCount);
        
        // Check if content is in children or next sibling (for preserveCaptureOperators mode)
        let contentToCapture: AnyStmlNode[] = [];
        
        if (node.children.length === 0) {
          // Look for next sibling when preserveCaptureOperators is true
          const parent = node.parent;
          if (parent && 'children' in parent) {
            const nodeIndex = parent.children.indexOf(node);
            if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
              const nextSibling = parent.children[nodeIndex + 1];
              if (nextSibling) {
                contentToCapture = [nextSibling];
              }
            }
          }
        } else {
          contentToCapture = node.children;
        }
        
        // No content to capture
        if (contentToCapture.length === 0) {
          return `${indent}<${tagName}${attrs} ${captureOp}>`;
        }
        
        // For multiple captures, always put content on next line
        if (captureCount > 1) {
          const children = this.formatCapturedContent(contentToCapture, depth + 1);
          return `${indent}<${tagName}${attrs} ${captureOp}>${this.options.newline}${children}`;
        }
        
        // Single capture: check if first content is text
        const firstContent = contentToCapture[0];
        if (firstContent?.type === NodeType.Text) {
          const textContent = (firstContent as TextNode).content;
          // Calculate full line length: indent + < + tagName + attrs + space + captureOp + > + textContent
          const fullLine = `${indent}<${tagName}${attrs} ${captureOp}>${textContent}`;
          const lineLength = fullLine.length;
          
          // Put text on same line if it fits within 70 chars
          if (lineLength <= 70) {
            const content = node.isRawContent ? textContent : escapeStml(textContent);
            return `${indent}<${tagName}${attrs} ${captureOp}>${content}`;
          }
        }
        
        // Otherwise, indent content (for tags or long text)
        const children = this.formatCapturedContent(contentToCapture, depth + 1);
        return `${indent}<${tagName}${attrs} ${captureOp}>${this.options.newline}${children}`;
      }
      
      case 'backward': {
        const captureOp = ')'.repeat(captureCount);
        return `${indent}<${captureOp} ${tagName}${attrs}>`;
      }
      
      case 'sandwich': {
        // Check if content is in children or next sibling
        let contentToCapture: AnyStmlNode[] = [];
        
        if (node.children.length === 0) {
          // Look for next sibling when preserveCaptureOperators is true
          const parent = node.parent;
          if (parent && 'children' in parent) {
            const nodeIndex = parent.children.indexOf(node);
            if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
              const nextSibling = parent.children[nodeIndex + 1];
              if (nextSibling) {
                contentToCapture = [nextSibling];
              }
            }
          }
        } else {
          contentToCapture = node.children;
        }
        
        if (contentToCapture.length === 0) {
          return `${indent}<= ${tagName}${attrs} =>`;
        }
        
        // Check if content is simple text
        const isSimpleText = contentToCapture.length === 1 && 
                           contentToCapture[0]?.type === NodeType.Text;
        
        if (isSimpleText) {
          const textContent = (contentToCapture[0] as TextNode).content;
          const content = node.isRawContent ? textContent : escapeStml(textContent);
          return `${indent}<= ${tagName}${attrs} =>${content}`;
        }
        
        const children = this.formatCapturedContent(contentToCapture, depth + 1);
        return `${indent}<= ${tagName}${attrs} =>${this.options.newline}${children}`;
      }
      
      default:
        // Shouldn't happen
        return this.formatElement({ ...node, captureDirection: undefined }, depth);
    }
  }

  private formatFragment(node: ElementNode, depth: number): string {
    const indent = this.indentString.repeat(depth);
    
    if (this.options.mode === 'xml') {
      // Convert to XML-compatible format
      const attrs = this.formatAttributes(node, depth, true);
      const xmlTag = 'stml:fragment';
      
      if (node.children.length === 0) {
        const space = this.options.compactSelfClosing ? '' : ' ';
        return `${indent}<${xmlTag}${attrs}${space}/>`;
      }
      
      const isSimple = this.isSimpleContent(node);
      if (isSimple) {
        const content = this.formatInlineContent(node);
        return `${indent}<${xmlTag}${attrs}>${content}</${xmlTag}>`;
      }
      
      const children = node.children
        .map(child => this.formatNode(child, depth + 1))
        .filter(s => s !== '')
        .join(this.options.newline);
      
      return `${indent}<${xmlTag}${attrs}>${this.options.newline}${children}${this.options.newline}${indent}</${xmlTag}>`;
    } else {
      // STML format
      const fragmentTag = node.fragmentId ? `#${node.fragmentId}` : '#';
      const attrs = this.formatAttributes(node, depth);
      
      if (node.children.length === 0) {
        const space = this.options.compactSelfClosing ? '' : ' ';
        return `${indent}<${fragmentTag}${attrs}${space}/>`;
      }
      
      const isSimple = this.isSimpleContent(node);
      if (isSimple) {
        const content = this.formatInlineContent(node);
        return `${indent}<${fragmentTag}${attrs}>${content}</#>`;
      }
      
      const children = node.children
        .map(child => this.formatNode(child, depth + 1))
        .filter(s => s !== '')
        .join(this.options.newline);
      
      return `${indent}<${fragmentTag}${attrs}>${this.options.newline}${children}${this.options.newline}${indent}</#>`;
    }
  }

  private formatAttributes(node: ElementNode, depth: number, includeFragmentId: boolean = false): string {
    if (node.attributes.size === 0 && (!includeFragmentId || !node.fragmentId)) {
      return '';
    }
    
    const entries: [string, string][] = [];
    
    // Add fragment ID as attribute in XML mode
    if (includeFragmentId && node.fragmentId && this.options.mode === 'xml') {
      entries.push(['id', node.fragmentId]);
    }
    
    // Collect attributes
    for (const [key, value] of node.attributes) {
      // Special handling for uuid attribute
      if (key === 'uuid') {
        if (value === 'true') {
          // Generate a new UUID for boolean uuid attribute
          entries.push(['uuid', generateUUID()]);
        } else {
          // Uppercase existing UUID values
          entries.push(['uuid', value.toUpperCase()]);
        }
      } else if (key === 'nid') {
        if (value === 'true') {
          // Generate a new Nano ID for boolean nid attribute (with dash formatting)
          entries.push(['nid', generateNanoId()]);
        } else {
          // Uppercase existing nid values, replace O with 0, and normalize formatting
          const uppercased = value.toUpperCase().replace(/O/g, '0');
          entries.push(['nid', formatNanoId(uppercased)]);
        }
      } else {
        entries.push([key, value]);
      }
    }
    
    // Sort if requested
    if (this.options.sortAttributes) {
      entries.sort((a, b) => a[0].localeCompare(b[0]));
    }
    
    // Format each attribute
    const formatted = entries.map(([key, value]) => {
      if (this.options.mode === 'stml' && value === 'true' && !key.includes(':')) {
        // Boolean attribute in STML (but not uuid or nid, which should always have a value)
        if (key === 'uuid' || key === 'nid') {
          // UUID and NID should never be formatted as boolean even if something went wrong
          return `${key}="${escapeStml(value)}"`;
        }
        return key;
      }
      return `${key}="${escapeStml(value)}"`;
    });
    
    // Check if we should split attributes across lines
    const shouldSplit = this.shouldSplitAttributes(formatted, depth);
    
    if (shouldSplit && this.options.indentAttributes) {
      const indent = this.indentString.repeat(depth + 1);
      const attrIndent = indent + this.attrIndentString;
      return this.options.newline + 
        formatted.map(attr => `${attrIndent}${attr}`).join(this.options.newline);
    }
    
    return formatted.length > 0 ? ' ' + formatted.join(' ') : '';
  }

  private shouldSplitAttributes(attrs: string[], depth: number): boolean {
    if (!this.options.maxLineLength) {
      return attrs.length > 3;  // Split if more than 3 attributes
    }
    
    const indent = this.indentString.repeat(depth);
    const inline = indent + '<tag' + attrs.join(' ') + '>';
    return inline.length > this.options.maxLineLength;
  }

  private isSimpleContent(node: ElementNode): boolean {
    // Check if content is simple enough to inline
    if (node.children.length === 0) return true;
    
    // Single text child
    if (node.children.length === 1) {
      const child = node.children[0]!;
      if (child.type !== NodeType.Text) return false;
      
      const text = (child as TextNode).content;
      
      // Don't inline if text has newlines (unless it's raw content)
      if (!node.isRawContent && text.includes('\n')) return false;
      
      // Don't inline if text is too long
      if (this.options.maxLineLength && text.length > 60) return false;
      
      return true;
    }
    
    // Check for mixed inline content (text + inline elements like em, strong, span, etc.)
    // This preserves the exact whitespace in cases like "text <em>emphasis</em> more text"
    return this.isMixedInlineContent(node);
  }
  
  private isMixedInlineContent(node: ElementNode): boolean {
    // Common inline elements that should stay on same line with text
    const inlineElements = new Set(['em', 'strong', 'b', 'i', 'u', 'span', 'a', 
                                    'code', 'sub', 'sup', 'mark', 'small']);
    
    // Check if all children are either text or inline elements
    for (const child of node.children) {
      if (child.type === NodeType.Text) {
        // Text nodes are fine, but check if they have block-level newlines
        const text = (child as TextNode).content;
        // If text starts/ends with newline, it's probably block-level content
        if (text.startsWith('\n') || text.endsWith('\n')) {
          return false;
        }
      } else if (child.type === NodeType.Element) {
        const elem = child as ElementNode;
        // Must be an inline element
        if (!inlineElements.has(elem.tagName)) {
          return false;
        }
        // Recursively check that inline element's content is also simple
        if (!this.isSimpleContent(elem)) {
          return false;
        }
      } else {
        // Other node types (comments, etc.) break inline flow
        return false;
      }
    }
    
    // Check total length isn't too long
    if (this.options.maxLineLength) {
      const totalLength = node.children.reduce((len, child) => {
        if (child.type === NodeType.Text) {
          return len + (child as TextNode).content.length;
        } else if (child.type === NodeType.Element) {
          // Rough estimate of element length
          return len + 10 + (child as ElementNode).tagName.length * 2;
        }
        return len;
      }, 0);
      
      if (totalLength > this.options.maxLineLength) {
        return false;
      }
    }
    
    return true;
  }

  private formatInlineContent(node: ElementNode): string {
    if (node.isRawContent) {
      // Raw content - preserve as-is
      const textNodes = node.children.filter(n => n.type === NodeType.Text) as TextNode[];
      const content = textNodes.map(n => n.content).join('');
      
      if (this.options.mode === 'xml') {
        // Wrap in CDATA for XML
        return `<![CDATA[${content}]]>`;
      }
      return content;
    }
    
    // Regular content - escape and format
    return node.children
      .map(child => {
        if (child.type === NodeType.Text) {
          return escapeStml((child as TextNode).content);
        }
        return this.formatNode(child, 0, undefined, undefined);
      })
      .join('');
  }

  private formatText(node: TextNode, depth: number): string {
    const parent = node.parent as ElementNode | undefined;
    
    // Don't escape if parent is raw content
    if (parent?.isRawContent) {
      // For raw content, return as-is (parent will handle CDATA wrapping)
      return node.content;
    }
    
    if (this.options.preserveWhitespace) {
      return escapeStml(node.content);
    }
    
    // Check if text has meaningful content
    const trimmed = node.content.trim();
    if (!trimmed) return '';
    
    // If text doesn't have newlines, just return trimmed version with indent
    if (!node.content.includes('\n')) {
      const indent = this.indentString.repeat(depth);
      return indent + escapeStml(trimmed);
    }
    
    // For multiline text, preserve internal structure but adjust base indentation
    const lines = node.content.split('\n');
    const nonEmptyLines = lines.filter(line => line.trim());
    
    if (nonEmptyLines.length === 0) return '';
    
    // Just return the first non-empty line with proper indent
    const indent = this.indentString.repeat(depth);
    return indent + escapeStml(trimmed);
  }

  private formatComment(content: string, depth: number): string {
    const indent = this.indentString.repeat(depth);
    
    // Check if comment spans multiple lines
    if (content.includes('\n')) {
      // Multi-line comment - preserve internal formatting
      const lines = content.split('\n');
      const formatted = lines
        .map((line, i) => {
          if (i === 0) return `${indent}<!--${line}`;
          if (i === lines.length - 1) return `${indent}${line}-->`;
          return `${indent}${line}`;
        })
        .join(this.options.newline);
      return formatted;
    }
    
    // Single line comment
    return `${indent}<!--${content}-->`;
  }
}

// Convenience functions
export function formatStml(node: AnyStmlNode, options?: Partial<FormatOptions>): string {
  const formatter = new StmlFormatter({ ...options, mode: 'stml' });
  return formatter.format(node);
}

export function formatXml(node: AnyStmlNode, options?: Partial<FormatOptions>): string {
  const formatter = new StmlFormatter({ ...options, mode: 'xml' });
  return formatter.format(node);
}

// Pretty print with default settings
export function prettyPrint(node: AnyStmlNode, mode: 'stml' | 'xml' = 'stml'): string {
  const formatter = new StmlFormatter({ 
    mode, 
    indent: 2,
    sortAttributes: false,
    maxLineLength: 80 
  });
  return formatter.format(node);
}