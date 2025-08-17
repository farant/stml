import type { ElementNode, AnyStmlNode } from './types';
import { NodeType } from './types';
import { SelectorParser, matchesSelector, SelectorType } from './selector';
import { isElement } from './utils';

/**
 * Find the first element matching the CSS selector
 */
export function querySelector(node: AnyStmlNode, selector: string): ElementNode | null {
  // Handle #? modifier - include fragments in search
  const includeFragments = selector.includes('#?');
  if (includeFragments) {
    // Remove #? and search both with and without fragments
    selector = selector.replace(/#\?/g, '');
  }
  
  const parsed = new SelectorParser(selector).parse();
  
  // Check current node if it's an element
  if (isElement(node) && matchesSelector(node, parsed)) {
    return node;
  }
  
  // Recursively search children
  if ((node.type === NodeType.Element || node.type === NodeType.Document) && 'children' in node) {
    for (const child of node.children) {
      // Skip fragments by default
      if (isElement(child) && child.isFragment && !includeFragments) {
        // But DO traverse if the fragment itself might be part of the selector path
        if (!couldMatchPath(child, parsed)) {
          continue;
        }
      }
      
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
  // Handle #? modifier - include fragments in search
  let includeFragments = selector.includes('#?');
  if (includeFragments) {
    // Remove #? and search normally (fragments won't block traversal)
    selector = selector.replace(/#\?/g, '');
  }
  
  const parsed = new SelectorParser(selector).parse();
  
  // Also include fragments if the selector explicitly targets them
  if (selectorTargetsFragments(parsed)) {
    includeFragments = true;
  }
  
  const results: ElementNode[] = [];
  
  function traverse(current: AnyStmlNode) {
    // Check current node if it's an element
    if (isElement(current) && matchesSelector(current, parsed)) {
      results.push(current);
    }
    
    // Recursively search children
    if ((current.type === NodeType.Element || current.type === NodeType.Document) && 'children' in current) {
      for (const child of current.children) {
        // Skip traversing into fragments by default
        if (isElement(child) && child.isFragment && !includeFragments) {
          // But DO traverse if the fragment itself might be part of the selector path
          // e.g., for "#section .item", we need to enter #section
          if (couldMatchPath(child, parsed)) {
            traverse(child);
          }
          // Otherwise skip this fragment
          continue;
        }
        traverse(child);
      }
    }
  }
  
  traverse(node);
  return results;
}

/**
 * Check if a selector explicitly targets fragments
 */
function selectorTargetsFragments(selector: any): boolean {
  let current = selector;
  while (current) {
    // Check if any part of the selector is a fragment selector
    if (current.type === SelectorType.Fragment) {
      return true;
    }
    // Check for :is(fragment) pseudo-selector
    if (current.type === SelectorType.Pseudo && 
        current.pseudoClass === 'is' && 
        current.pseudoArgs?.trim() === 'fragment') {
      return true;
    }
    // Check for :not(fragment) pseudo-selector (also needs to see fragments)
    if (current.type === SelectorType.Pseudo && 
        current.pseudoClass === 'not' && 
        current.pseudoArgs?.trim() === 'fragment') {
      return true;
    }
    current = current.next;
  }
  return false;
}

/**
 * Check if an element could be part of the selector matching path
 */
function couldMatchPath(element: ElementNode, selector: any): boolean {
  // For fragments, check if the selector could match this fragment
  // or needs to traverse through it
  let current = selector;
  while (current) {
    // If selector has an ID that matches this fragment, we need to enter
    if (current.type === SelectorType.Id && element.fragmentId === current.value) {
      return true;
    }
    // If selector targets fragments specifically
    if (current.type === SelectorType.Fragment) {
      return true;
    }
    // If selector is a UUID prefix that could match this fragment's UUID/NID
    if (current.type === SelectorType.UuidPrefix) {
      const uuid = element.attributes.get('uuid');
      const nid = element.attributes.get('nid');
      if (uuid || nid) {
        // Check if this fragment could match the UUID selector
        const normalizedPrefix = current.value?.replace(/-/g, '').toLowerCase().replace(/o/g, '0') || '';
        if (uuid) {
          const normalizedUuid = uuid.replace(/-/g, '').toLowerCase();
          if (normalizedUuid.startsWith(normalizedPrefix)) {
            return true;
          }
        }
        if (nid) {
          const normalizedNid = nid.replace(/-/g, '').toLowerCase().replace(/o/g, '0');
          if (normalizedNid.startsWith(normalizedPrefix)) {
            return true;
          }
        }
      }
    }
    current = current.next;
  }
  return false;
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