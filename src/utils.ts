import { NodeType } from './types';
import type {
  AnyStmlNode,
  DocumentNode,
  ElementNode,
  TextNode
} from './types';

export function isElement(node: AnyStmlNode): node is ElementNode {
  return node.type === NodeType.Element;
}

export function isText(node: AnyStmlNode): node is TextNode {
  return node.type === NodeType.Text;
}

export function isDocument(node: AnyStmlNode): node is DocumentNode {
  return node.type === NodeType.Document;
}

export function getElementsByTagName(node: AnyStmlNode, tagName: string): ElementNode[] {
  const results: ElementNode[] = [];
  
  function traverse(current: AnyStmlNode) {
    if (isElement(current)) {
      if (current.tagName === tagName) {
        results.push(current);
      }
      current.children.forEach(traverse);
    } else if (isDocument(current)) {
      current.children.forEach(traverse);
    }
  }
  
  traverse(node);
  return results;
}

export function getElementById(node: AnyStmlNode, id: string): ElementNode | null {
  if (isElement(node)) {
    if (node.attributes.get('id') === id) {
      return node;
    }
    
    for (const child of node.children) {
      const found = getElementById(child, id);
      if (found) return found;
    }
  } else if (isDocument(node)) {
    for (const child of node.children) {
      const found = getElementById(child, id);
      if (found) return found;
    }
  }
  
  return null;
}

export function getTextContent(node: AnyStmlNode): string {
  if (isText(node)) {
    return node.content;
  }
  
  if (isElement(node) || isDocument(node)) {
    return node.children.map(getTextContent).join('');
  }
  
  return '';
}

export function toStmlString(node: AnyStmlNode, indent: number = 0): string {
  const spaces = '  '.repeat(indent);
  
  switch (node.type) {
    case NodeType.Document:
      return node.children.map(child => toStmlString(child, indent)).join('\n');
      
    case NodeType.Element:
      const attrs = Array.from(node.attributes.entries())
        .map(([key, value]) => {
          // Handle boolean attributes
          if (value === 'true') {
            return key;
          }
          return `${key}="${escapeStml(value)}"`;
        })
        .join(' ');
      
      const openTag = `${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}${node.isRawContent ? '!' : ''}`;
      
      if (node.children.length === 0) {
        return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}/>`;
      }
      
      const hasTextOnly = node.children.every(child => child.type === NodeType.Text);
      
      if (hasTextOnly) {
        const content = node.children.map(child => toStmlString(child, 0)).join('');
        return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}>${content}</${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}>`;
      }
      
      const children = node.children
        .map(child => toStmlString(child, indent + 1))
        .join('\n');
      
      return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}>\n${children}\n${spaces}</${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}>`;
      
    case NodeType.Text:
      const text = escapeStml(node.content);
      return indent === 0 ? text : spaces + text;
      
    case NodeType.Comment:
      return `${spaces}<!--${node.content}-->`;
      
    case NodeType.CData:
      return `${spaces}<![CDATA[${node.content}]]>`;
      
    case NodeType.ProcessingInstruction:
      return `${spaces}<?${node.target}${node.data ? ' ' + node.data : ''}?>`;
      
    case NodeType.DocType:
      return `${spaces}<!DOCTYPE ${node.declaration}>`;
      
    default:
      return '';
  }
}

export function escapeStml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function unescapeStml(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function validateStml(stml: string): { valid: boolean; error?: string } {
  try {
    const { StmlParser } = require('./parser');
    const parser = new StmlParser(stml);
    parser.parse();
    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}