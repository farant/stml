/**
 * Query operations for STML - "wright-sized" query module
 * Handles find, filter, and selector-based operations
 */

import type { AnyStmlNode } from '../types';
import { querySelector, querySelectorAll, matches, closest } from '../query';
import { isElement } from '../utils';

export class QueryOperations {
  /**
   * Find elements matching a CSS selector
   */
  static find(nodes: AnyStmlNode[], selector: string): AnyStmlNode[] {
    const results: AnyStmlNode[] = [];
    const seen = new Set<AnyStmlNode>();
    
    for (const node of nodes) {
      const found = querySelectorAll(node, selector);
      for (const el of found) {
        if (!seen.has(el)) {
          seen.add(el);
          results.push(el);
        }
      }
    }
    
    return results;
  }

  /**
   * Filter nodes by selector or predicate
   */
  static filter(
    nodes: AnyStmlNode[], 
    selector: string | ((node: AnyStmlNode, index: number) => boolean)
  ): AnyStmlNode[] {
    if (typeof selector === 'function') {
      return nodes.filter((node, i) => selector(node, i));
    }
    
    return nodes.filter(node => isElement(node) && matches(node, selector));
  }

  /**
   * Check if any node matches selector
   */
  static is(nodes: AnyStmlNode[], selector: string): boolean {
    return nodes.some(node => isElement(node) && matches(node, selector));
  }

  /**
   * Check if any node has the selector
   */
  static has(nodes: AnyStmlNode[], selector: string): boolean {
    for (const node of nodes) {
      const found = querySelector(node, selector);
      if (found) return true;
    }
    return false;
  }

  /**
   * Get nodes that don't match selector
   */
  static not(nodes: AnyStmlNode[], selector: string): AnyStmlNode[] {
    return nodes.filter(node => !isElement(node) || !matches(node, selector));
  }

  /**
   * Find closest ancestor matching selector
   */
  static closest(nodes: AnyStmlNode[], selector: string): AnyStmlNode | null {
    for (const node of nodes) {
      if (isElement(node)) {
        const found = closest(node, selector);
        if (found) return found;
      }
    }
    return null;
  }
}