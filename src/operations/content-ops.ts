import type { AnyStmlNode, DocumentNode } from '../types';
import { NodeType } from '../types';
import { isElement, isDocument, isText, getTextContent } from '../utils';
import { 
  getOuterStml,
  getOuterXml,
  getInnerStml,
  getInnerXml
} from '../utils';

/**
 * Content operations for STML nodes
 */
export class ContentOperations {
  /**
   * Get text content of nodes
   */
  static getText(nodes: AnyStmlNode[]): string {
    return nodes.map(getTextContent).join('');
  }

  /**
   * Set text content of nodes
   */
  static setText(nodes: AnyStmlNode[], content: string): void {
    for (const node of nodes) {
      if (isElement(node) || isDocument(node)) {
        // Clear existing children and add text node
        node.children = [{
          type: NodeType.Text,
          content,
          parent: node
        }];
      } else if (isText(node)) {
        node.content = content;
      }
    }
  }

  /**
   * Get the tag name of the first element
   */
  static tagName(nodes: AnyStmlNode[]): string | undefined {
    const firstElement = nodes.find(isElement);
    return firstElement?.tagName;
  }

  /**
   * Get the outer HTML/STML of the first matched element
   */
  static outerHTML(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getOuterStml(nodes[0]!);
  }

  static outerStml(nodes: AnyStmlNode[]): string {
    return ContentOperations.outerHTML(nodes);
  }

  static outerXml(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getOuterXml(nodes[0]!);
  }

  /**
   * Get the inner HTML/STML of the first matched element
   */
  static innerHTML(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getInnerStml(nodes[0]!);
  }

  static innerStml(nodes: AnyStmlNode[]): string {
    return ContentOperations.innerHTML(nodes);
  }

  static innerXml(nodes: AnyStmlNode[]): string {
    if (nodes.length === 0) return '';
    return getInnerXml(nodes[0]!);
  }

  /**
   * Set inner HTML/STML content
   */
  static setInnerHTML(
    nodes: AnyStmlNode[], 
    content: string | AnyStmlNode[],
    parseContent: (content: any) => AnyStmlNode[],
    cloneNode: (node: AnyStmlNode) => AnyStmlNode
  ): void {
    const parsed = parseContent(content);
    
    for (const node of nodes) {
      if (isElement(node) || isDocument(node)) {
        // Clear existing children
        node.children = [];
        
        // Add new children
        for (const newChild of parsed) {
          const clone = cloneNode(newChild);
          clone.parent = node;
          node.children.push(clone);
        }
      }
    }
  }

  /**
   * Get the root element
   */
  static root(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const roots: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if (isDocument(node) && node.rootElement) {
        if (!roots.includes(node.rootElement)) {
          roots.push(node.rootElement);
        }
      } else {
        // Find the root by traversing up
        let current: AnyStmlNode | undefined = node;
        while (current?.parent && current.parent.type !== NodeType.Document) {
          current = current.parent;
        }
        if (current && !roots.includes(current)) {
          roots.push(current);
        }
      }
    }
    
    return roots;
  }

  /**
   * Get the document node
   */
  static document(nodes: AnyStmlNode[]): DocumentNode[] {
    const docs: DocumentNode[] = [];
    
    for (const node of nodes) {
      if (isDocument(node)) {
        if (!docs.includes(node)) {
          docs.push(node);
        }
      } else {
        // Find document by traversing up
        let current: AnyStmlNode | undefined = node;
        while (current?.parent) {
          current = current.parent;
        }
        if (isDocument(current) && !docs.includes(current)) {
          docs.push(current);
        }
      }
    }
    
    return docs;
  }

  /**
   * Check if the first element has raw content (! suffix)
   */
  static isRawContent(nodes: AnyStmlNode[]): boolean {
    if (nodes.length === 0) return false;
    const node = nodes[0];
    if (!node) return false;
    return isElement(node) && node.isRawContent === true;
  }
}