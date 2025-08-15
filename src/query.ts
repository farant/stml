import type { ElementNode, AnyStmlNode } from './types';
import { NodeType } from './types';
import { SelectorParser, matchesSelector } from './selector';
import { isElement } from './utils';

/**
 * Find the first element matching the CSS selector
 */
export function querySelector(node: AnyStmlNode, selector: string): ElementNode | null {
  const parsed = new SelectorParser(selector).parse();
  
  // Check current node if it's an element
  if (isElement(node) && matchesSelector(node, parsed)) {
    return node;
  }
  
  // Recursively search children
  if ((node.type === NodeType.Element || node.type === NodeType.Document) && 'children' in node) {
    for (const child of node.children) {
      const result = querySelector(child, selector);
      if (result) {
        return result;
      }
    }
  }
  
  return null;
}

/**
 * Find all elements matching the CSS selector
 */
export function querySelectorAll(node: AnyStmlNode, selector: string): ElementNode[] {
  const parsed = new SelectorParser(selector).parse();
  const results: ElementNode[] = [];
  
  function traverse(current: AnyStmlNode) {
    // Check current node if it's an element
    if (isElement(current) && matchesSelector(current, parsed)) {
      results.push(current);
    }
    
    // Recursively search children
    if ((current.type === NodeType.Element || current.type === NodeType.Document) && 'children' in current) {
      for (const child of current.children) {
        traverse(child);
      }
    }
  }
  
  traverse(node);
  return results;
}

/**
 * Check if an element matches a CSS selector
 */
export function matches(element: ElementNode, selector: string): boolean {
  const parsed = new SelectorParser(selector).parse();
  return matchesSelector(element, parsed);
}

/**
 * Find the closest ancestor (including self) that matches the selector
 */
export function closest(element: ElementNode, selector: string): ElementNode | null {
  const parsed = new SelectorParser(selector).parse();
  
  let current: AnyStmlNode | undefined = element;
  while (current) {
    if (isElement(current) && matchesSelector(current, parsed)) {
      return current;
    }
    current = current.parent;
  }
  
  return null;
}