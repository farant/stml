import type { AnyStmlNode } from '../types';
import { isElement, isDocument } from '../utils';
import { matches } from '../query';

/**
 * Traversal operations for navigating STML trees
 */
export class TraversalOperations {
  /**
   * Get the parent of each element
   */
  static parent(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const parents: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if (node.parent && !parents.includes(node.parent)) {
        parents.push(node.parent);
      }
    }
    
    return parents;
  }

  /**
   * Get all parents up to the document
   */
  static parents(nodes: AnyStmlNode[], selector?: string): AnyStmlNode[] {
    const parents: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      let current = node.parent;
      while (current) {
        if (!parents.includes(current)) {
          if (!selector || (isElement(current) && matches(current, selector))) {
            parents.push(current);
          }
        }
        current = current.parent;
      }
    }
    
    return parents;
  }

  /**
   * Get the children of each element
   */
  static children(nodes: AnyStmlNode[], selector?: string): AnyStmlNode[] {
    const children: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        for (const child of node.children) {
          if (!children.includes(child)) {
            if (!selector || (isElement(child) && matches(child, selector))) {
              children.push(child);
            }
          }
        }
      }
    }
    
    return children;
  }

  /**
   * Get the next sibling of each element
   */
  static next(nodes: AnyStmlNode[], selector?: string): AnyStmlNode[] {
    const siblings: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0 && index < parent.children.length - 1) {
            const next = parent.children[index + 1];
            if (next && (!selector || (isElement(next) && matches(next, selector)))) {
              if (!siblings.includes(next)) {
                siblings.push(next);
              }
            }
          }
        }
      }
    }
    
    return siblings;
  }

  /**
   * Get the previous sibling of each element
   */
  static prev(nodes: AnyStmlNode[], selector?: string): AnyStmlNode[] {
    const siblings: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index > 0) {
            const prev = parent.children[index - 1];
            if (prev && (!selector || (isElement(prev) && matches(prev, selector)))) {
              if (!siblings.includes(prev)) {
                siblings.push(prev);
              }
            }
          }
        }
      }
    }
    
    return siblings;
  }

  /**
   * Get all siblings of each element
   */
  static siblings(nodes: AnyStmlNode[], selector?: string): AnyStmlNode[] {
    const siblings: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          for (const child of parent.children) {
            if (child !== node && !siblings.includes(child)) {
              if (!selector || (isElement(child) && matches(child, selector))) {
                siblings.push(child);
              }
            }
          }
        }
      }
    }
    
    return siblings;
  }
}