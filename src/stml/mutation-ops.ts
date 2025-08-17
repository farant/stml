/**
 * Mutation operations for STML
 * Handles DOM manipulation - append, prepend, remove, replace
 */

import type { AnyStmlNode } from '../types';
import { NodeType } from '../types';
import { isElement, isDocument } from '../utils';
import { StmlParser } from '../parser';

export class MutationOperations {
  /**
   * Append content to nodes
   */
  static append(nodes: AnyStmlNode[], content: string | AnyStmlNode | AnyStmlNode[]): void {
    const parsed = MutationOperations.parseContent(content);
    
    for (const node of nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        for (const newNode of parsed) {
          const clone = MutationOperations.cloneNode(newNode);
          clone.parent = node;
          node.children.push(clone);
        }
      }
    }
  }

  /**
   * Prepend content to nodes
   */
  static prepend(nodes: AnyStmlNode[], content: string | AnyStmlNode | AnyStmlNode[]): void {
    const parsed = MutationOperations.parseContent(content);
    
    for (const node of nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        const newNodes = parsed.map(n => {
          const clone = MutationOperations.cloneNode(n);
          clone.parent = node;
          return clone;
        });
        node.children.unshift(...newNodes);
      }
    }
  }

  /**
   * Insert content before nodes
   */
  static before(nodes: AnyStmlNode[], content: string | AnyStmlNode | AnyStmlNode[]): void {
    const parsed = MutationOperations.parseContent(content);
    
    for (const node of nodes) {
      const parent = node.parent;
      if (parent && 'children' in parent) {
        const index = parent.children.indexOf(node);
        if (index >= 0) {
          const newNodes = parsed.map(n => {
            const clone = MutationOperations.cloneNode(n);
            clone.parent = parent;
            return clone;
          });
          parent.children.splice(index, 0, ...newNodes);
        }
      }
    }
  }

  /**
   * Insert content after nodes
   */
  static after(nodes: AnyStmlNode[], content: string | AnyStmlNode | AnyStmlNode[]): void {
    const parsed = MutationOperations.parseContent(content);
    
    for (const node of nodes) {
      const parent = node.parent;
      if (parent && 'children' in parent) {
        const index = parent.children.indexOf(node);
        if (index >= 0) {
          const newNodes = parsed.map(n => {
            const clone = MutationOperations.cloneNode(n);
            clone.parent = parent;
            return clone;
          });
          parent.children.splice(index + 1, 0, ...newNodes);
        }
      }
    }
  }

  /**
   * Remove nodes from tree
   */
  static remove(nodes: AnyStmlNode[]): void {
    for (const node of nodes) {
      const parent = node.parent;
      if (parent && 'children' in parent) {
        const index = parent.children.indexOf(node);
        if (index >= 0) {
          parent.children.splice(index, 1);
        }
      }
    }
  }

  /**
   * Replace nodes with content
   */
  static replaceWith(nodes: AnyStmlNode[], content: string | AnyStmlNode | AnyStmlNode[]): void {
    const parsed = MutationOperations.parseContent(content);
    
    for (const node of nodes) {
      const parent = node.parent;
      if (parent && 'children' in parent) {
        const index = parent.children.indexOf(node);
        if (index >= 0) {
          const newNodes = parsed.map(n => {
            const clone = MutationOperations.cloneNode(n);
            clone.parent = parent;
            return clone;
          });
          parent.children.splice(index, 1, ...newNodes);
        }
      }
    }
  }

  /**
   * Empty all children
   */
  static empty(nodes: AnyStmlNode[]): void {
    for (const node of nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        node.children = [];
      }
    }
  }

  // Helper methods
  
  private static parseContent(content: string | AnyStmlNode | AnyStmlNode[]): AnyStmlNode[] {
    if (typeof content === 'string') {
      const parser = new StmlParser(content);
      const doc = parser.parse();
      return doc.rootElement ? [doc.rootElement] : doc.children;
    } else if (Array.isArray(content)) {
      return content;
    } else {
      return [content];
    }
  }

  static cloneNode(node: AnyStmlNode): AnyStmlNode {
    const clone: any = { ...node, parent: undefined };
    
    if ('children' in node) {
      clone.children = node.children.map(child => {
        const childClone = MutationOperations.cloneNode(child);
        childClone.parent = clone;
        return childClone;
      });
    }
    
    if ('attributes' in node && node.attributes instanceof Map) {
      clone.attributes = new Map(node.attributes);
    }
    
    return clone;
  }
}