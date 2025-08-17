import type { AnyStmlNode } from '../types';
import { NodeType } from '../types';
import { isElement, isDocument } from '../utils';
import { StmlParser } from '../parser';

/**
 * DOM mutation operations for STML nodes
 */
export class MutationOperations {
  /**
   * Append child nodes
   */
  static append(
    parents: AnyStmlNode[], 
    content: string | AnyStmlNode | AnyStmlNode[],
    parseContent: (content: any) => AnyStmlNode[],
    cloneNode: (node: AnyStmlNode) => AnyStmlNode
  ): void {
    const nodesToAppend = parseContent(content);
    
    for (const parent of parents) {
      if ((isElement(parent) || isDocument(parent)) && 'children' in parent) {
        for (const node of nodesToAppend) {
          const clone = cloneNode(node);
          clone.parent = parent;
          parent.children.push(clone);
        }
      }
    }
  }

  /**
   * Prepend child nodes
   */
  static prepend(
    parents: AnyStmlNode[], 
    content: string | AnyStmlNode | AnyStmlNode[],
    parseContent: (content: any) => AnyStmlNode[],
    cloneNode: (node: AnyStmlNode) => AnyStmlNode
  ): void {
    const nodesToPrepend = parseContent(content);
    
    for (const parent of parents) {
      if ((isElement(parent) || isDocument(parent)) && 'children' in parent) {
        for (let i = nodesToPrepend.length - 1; i >= 0; i--) {
          const clone = cloneNode(nodesToPrepend[i]!);
          clone.parent = parent;
          parent.children.unshift(clone);
        }
      }
    }
  }

  /**
   * Remove nodes from their parents
   */
  static remove(nodes: AnyStmlNode[]): void {
    for (const node of nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0) {
            parent.children.splice(index, 1);
          }
        }
      }
    }
  }

  /**
   * Empty all child nodes
   */
  static empty(nodes: AnyStmlNode[]): void {
    for (const node of nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        node.children = [];
      }
    }
  }

  /**
   * Replace nodes with new content
   */
  static replaceWith(
    nodes: AnyStmlNode[], 
    content: string | AnyStmlNode | AnyStmlNode[],
    parseContent: (content: any) => AnyStmlNode[],
    cloneNode: (node: AnyStmlNode) => AnyStmlNode
  ): void {
    const replacement = parseContent(content);
    
    for (const node of nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0) {
            // Remove the old node and insert replacements
            parent.children.splice(index, 1, ...replacement.map(n => {
              const clone = cloneNode(n);
              clone.parent = parent;
              return clone;
            }));
          }
        }
      }
    }
  }

  /**
   * Clone a node deeply
   */
  static cloneNode(node: AnyStmlNode): AnyStmlNode {
    const clone: any = { ...node, parent: undefined };
    
    if ('children' in node) {
      clone.children = node.children.map((child: AnyStmlNode) => {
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