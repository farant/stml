/**
 * Content operations for STML
 * Handles text, HTML, formatting, and serialization
 */

import type { AnyStmlNode } from '../types';
import { NodeType } from '../types';
import { 
  getTextContent, 
  toStmlString, 
  getInnerStml, 
  getOuterStml,
  getInnerXml,
  getOuterXml 
} from '../utils';
import { formatStml, formatXml } from '../formatter';
import { isElement, isDocument } from '../utils';
import { StmlParser } from '../parser';
import { MutationOperations } from './mutation-ops';

export interface FormatOptions {
  indent?: string;
  newline?: string;
  preserveWhitespace?: boolean;
  selfClosing?: boolean;
}

export class ContentOperations {
  /**
   * Get or set text content
   */
  static text(nodes: AnyStmlNode[], content?: string): string | void {
    if (content === undefined) {
      // Get text
      return nodes.map(node => getTextContent(node)).join('');
    }
    
    // Set text - clear children and add text node
    for (const node of nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        node.children = [{
          type: NodeType.Text,
          content: content,
          parent: node
        }];
      }
    }
  }

  /**
   * Get or set inner HTML/STML
   */
  static html(nodes: AnyStmlNode[], content?: string): string | void {
    if (content === undefined) {
      // Get HTML
      if (nodes.length === 0) return '';
      return getInnerStml(nodes[0]!);
    }
    
    // Set HTML
    const parsed = ContentOperations.parseContent(content);
    
    for (const node of nodes) {
      if (isElement(node) || isDocument(node)) {
        // Clear existing children
        node.children = [];
        
        // Add new children
        for (const newChild of parsed) {
          const clone = MutationOperations.cloneNode(newChild);
          clone.parent = node;
          node.children.push(clone);
        }
      }
    }
  }

  /**
   * Get outer HTML/STML
   */
  static outerHTML(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getOuterStml(nodes[0]!);
  }

  /**
   * Get inner HTML/STML
   */
  static innerHTML(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getInnerStml(nodes[0]!);
  }

  /**
   * Get outer XML
   */
  static outerXml(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getOuterXml(nodes[0]!);
  }

  /**
   * Get inner XML
   */
  static innerXml(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getInnerXml(nodes[0]!);
  }

  /**
   * Convert to STML string
   */
  static toString(nodes: AnyStmlNode[]): string {
    return nodes.map(node => toStmlString(node)).join('\n');
  }

  /**
   * Format as pretty-printed STML
   */
  static format(nodes: AnyStmlNode[], options?: FormatOptions): string {
    if (nodes.length === 0) return '';
    return formatStml(nodes[0]!, options);
  }

  /**
   * Format as pretty-printed XML
   */
  static formatXml(nodes: AnyStmlNode[], options?: FormatOptions): string {
    if (nodes.length === 0) return '';
    return formatXml(nodes[0]!, options);
  }

  /**
   * Check if first element has raw content
   */
  static isRawContent(nodes: AnyStmlNode[]): boolean {
    if (nodes.length === 0) return false;
    const node = nodes[0];
    if (!node) return false;
    return isElement(node) && node.isRawContent === true;
  }

  /**
   * Get tag name of first element
   */
  static tagName(nodes: AnyStmlNode[]): string | undefined {
    const firstElement = nodes.find(isElement);
    return firstElement?.tagName;
  }

  // Helper methods
  
  private static parseContent(content: string): AnyStmlNode[] {
    const parser = new StmlParser(content);
    const doc = parser.parse();
    return doc.rootElement ? [doc.rootElement] : doc.children;
  }
}