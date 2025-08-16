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
    return this.formatNode(node, depth);
  }

  private formatNode(node: AnyStmlNode, depth: number): string {
    const indent = this.indentString.repeat(depth);
    
    switch (node.type) {
      case NodeType.Document:
        return node.children
          .map(child => this.formatNode(child, depth))
          .join(this.options.newline);
      
      case NodeType.Element:
        return this.formatElement(node, depth);
      
      case NodeType.Text:
        return this.formatText(node, depth);
      
      case NodeType.Comment:
        return this.formatComment(node.content, depth);
      
      case NodeType.ProcessingInstruction:
        return `${indent}<?${node.target}${node.data ? ' ' + node.data : ''}?>`;
      
      case NodeType.DocType:
        return `${indent}<!DOCTYPE ${node.declaration}>`;
      
      case NodeType.Transclusion:
        return `${indent}<<${node.selector}>>`;
      
      default:
        return '';
    }
  }

  private formatElement(node: ElementNode, depth: number): string {
    const indent = this.indentString.repeat(depth);
    
    // Handle fragments
    if (node.isFragment) {
      return this.formatFragment(node, depth);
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
      return `${indent}<${openTag}${attrs}${space}/>`;
    }
    
    // Check if content is simple (text only, fits on one line)
    const isSimpleContent = this.isSimpleContent(node);
    
    if (isSimpleContent) {
      const content = this.formatInlineContent(node);
      return `${indent}<${openTag}${attrs}>${content}</${tagName}>`;
    }
    
    // Format children with indentation
    const children = node.children
      .map(child => this.formatNode(child, depth + 1))
      .filter(s => s !== '')  // Remove empty lines
      .join(this.options.newline);
    
    return `${indent}<${openTag}${attrs}>${this.options.newline}${children}${this.options.newline}${indent}</${tagName}>`;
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
    if (node.children.length > 1) return false;
    
    const child = node.children[0]!;
    if (child.type !== NodeType.Text) return false;
    
    const text = (child as TextNode).content;
    
    // Don't inline if text has newlines (unless it's raw content)
    if (!node.isRawContent && text.includes('\n')) return false;
    
    // Don't inline if text is too long
    if (this.options.maxLineLength && text.length > 60) return false;
    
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
        return this.formatNode(child, 0);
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