import { NodeType } from './types';
import type {
  AnyXmlNode,
  DocumentNode,
  ElementNode,
  TextNode
} from './types';

export function isElement(node: AnyXmlNode): node is ElementNode {
  return node.type === NodeType.Element;
}

export function isText(node: AnyXmlNode): node is TextNode {
  return node.type === NodeType.Text;
}

export function isDocument(node: AnyXmlNode): node is DocumentNode {
  return node.type === NodeType.Document;
}

export function getElementsByTagName(node: AnyXmlNode, tagName: string): ElementNode[] {
  const results: ElementNode[] = [];
  
  function traverse(current: AnyXmlNode) {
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

export function getElementById(node: AnyXmlNode, id: string): ElementNode | null {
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

export function getTextContent(node: AnyXmlNode): string {
  if (isText(node)) {
    return node.content;
  }
  
  if (isElement(node) || isDocument(node)) {
    return node.children.map(getTextContent).join('');
  }
  
  return '';
}

export function toXmlString(node: AnyXmlNode, indent: number = 0): string {
  const spaces = '  '.repeat(indent);
  
  switch (node.type) {
    case NodeType.Document:
      return node.children.map(child => toXmlString(child, indent)).join('\n');
      
    case NodeType.Element:
      const attrs = Array.from(node.attributes.entries())
        .map(([key, value]) => `${key}="${escapeXml(value)}"`)
        .join(' ');
      
      const openTag = `${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}`;
      
      if (node.children.length === 0) {
        return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}/>`;
      }
      
      const hasTextOnly = node.children.every(child => child.type === NodeType.Text);
      
      if (hasTextOnly) {
        const content = node.children.map(child => toXmlString(child, 0)).join('');
        return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}>${content}</${openTag}>`;
      }
      
      const children = node.children
        .map(child => toXmlString(child, indent + 1))
        .join('\n');
      
      return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}>\n${children}\n${spaces}</${openTag}>`;
      
    case NodeType.Text:
      const text = escapeXml(node.content);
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

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function unescapeXml(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function validateXml(xml: string): { valid: boolean; error?: string } {
  try {
    const { XmlParser } = require('./parser');
    const parser = new XmlParser(xml);
    parser.parse();
    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}