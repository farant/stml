/**
 * Traversal operations for STML - Tree navigation
 * Handles parent, children, siblings, and other traversal methods
 */

import { NodeType } from '../types';
import type { AnyStmlNode, ElementNode } from '../types';
import { isElement, isDocument } from '../utils';

export class TraversalOperations {
  /**
   * Get parent nodes
   */
  static parent(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const parents: AnyStmlNode[] = [];
    const seen = new Set<AnyStmlNode>();
    
    for (const node of nodes) {
      if (node.parent && !seen.has(node.parent)) {
        seen.add(node.parent);
        parents.push(node.parent);
      }
    }
    
    return parents;
  }

  /**
   * Get all children
   */
  static children(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const children: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        children.push(...node.children);
      }
    }
    
    return children;
  }

  /**
   * Get first child of each node
   */
  static firstChild(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const results: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if ('children' in node && node.children.length > 0) {
        results.push(node.children[0]!);
      }
    }
    
    return results;
  }

  /**
   * Get last child of each node
   */
  static lastChild(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const results: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      if ('children' in node && node.children.length > 0) {
        results.push(node.children[node.children.length - 1]!);
      }
    }
    
    return results;
  }

  /**
   * Get all siblings (excluding self)
   */
  static siblings(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const siblings: AnyStmlNode[] = [];
    const nodeSet = new Set(nodes);
    
    for (const node of nodes) {
      const parent = node.parent;
      if (parent && 'children' in parent) {
        for (const sibling of parent.children) {
          if (!nodeSet.has(sibling)) {
            siblings.push(sibling);
          }
        }
      }
    }
    
    return siblings;
  }

  /**
   * Get next sibling
   */
  static next(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const results: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      const parent = node.parent;
      if (parent && 'children' in parent) {
        const index = parent.children.indexOf(node);
        if (index >= 0 && index < parent.children.length - 1) {
          results.push(parent.children[index + 1]!);
        }
      }
    }
    
    return results;
  }

  /**
   * Get previous sibling
   */
  static prev(nodes: AnyStmlNode[]): AnyStmlNode[] {
    const results: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      const parent = node.parent;
      if (parent && 'children' in parent) {
        const index = parent.children.indexOf(node);
        if (index > 0) {
          results.push(parent.children[index - 1]!);
        }
      }
    }
    
    return results;
  }
}