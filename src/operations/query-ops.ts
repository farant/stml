import type { AnyStmlNode, ElementNode } from '../types';
import { NodeType } from '../types';
import { 
  querySelector, 
  querySelectorAll, 
  matches, 
  closest 
} from '../query';
import { isElement } from '../utils';

/**
 * Query operations for STML nodes
 */
export class QueryOperations {
  /**
   * Find elements matching a CSS selector
   */
  static find(nodes: AnyStmlNode[], selector: string): AnyStmlNode[] {
    const results: AnyStmlNode[] = [];
    
    for (const node of nodes) {
      const found = querySelectorAll(node, selector);
      results.push(...found);
    }
    
    // Remove duplicates
    return Array.from(new Set(results));
  }

  /**
   * Filter current elements by selector
   */
  static filter(
    nodes: AnyStmlNode[], 
    selector: string | ((node: AnyStmlNode, index: number) => boolean)
  ): AnyStmlNode[] {
    if (typeof selector === 'string') {
      return nodes.filter(node => 
        isElement(node) && matches(node, selector)
      );
    } else {
      return nodes.filter(selector);
    }
  }

  /**
   * Filter to only element nodes
   */
  static elements(nodes: AnyStmlNode[]): AnyStmlNode[] {
    return nodes.filter(isElement);
  }

  /**
   * Check if any element matches a selector
   */
  static is(nodes: AnyStmlNode[], selector: string): boolean {
    return nodes.some(node => isElement(node) && matches(node, selector));
  }

  /**
   * Find the closest ancestor matching a selector
   */
  static closest(nodes: AnyStmlNode[], selector: string): ElementNode[] {
    const results: ElementNode[] = [];
    
    for (const node of nodes) {
      if (isElement(node)) {
        const found = closest(node, selector);
        if (found && !results.includes(found)) {
          results.push(found);
        }
      }
    }
    
    return results;
  }
}