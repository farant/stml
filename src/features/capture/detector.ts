/**
 * The "œil-wright" - Detector for capture operators
 * Finds and identifies capture operators in the AST
 */

import { NodeType } from '../../types';
import type { AnyStmlNode } from '../../types';
import type { ElementWithCapture, CaptureOperator } from './types';

/**
 * Check if a node tree contains any capture operators
 */
export function hasCaptureOperators(node: AnyStmlNode): boolean {
  if (node.type === NodeType.Element) {
    const element = node as ElementWithCapture;
    if (element.__forwardCapture || 
        element.__backwardCapture || 
        element.__sandwichCapture) {
      return true;
    }
  }
  
  if ('children' in node) {
    for (const child of node.children) {
      if (hasCaptureOperators(child)) {
        return true;
      }
    }
  }
  
  return false;
}

/**
 * Detect what type of capture operator an element has
 */
export function detectCaptureType(element: ElementWithCapture): CaptureOperator | null {
  if (element.__forwardCapture) {
    return {
      type: 'forward',
      element,
      count: element.__forwardCapture
    };
  }
  
  if (element.__backwardCapture) {
    return {
      type: 'backward',
      element,
      count: element.__backwardCapture
    };
  }
  
  if (element.__sandwichCapture) {
    return {
      type: 'sandwich',
      element,
      count: 1
    };
  }
  
  return null;
}

/**
 * Check if a node is a comment (transparent for capture operations)
 */
export function isComment(node: AnyStmlNode): boolean {
  return node.type === NodeType.Comment;
}

/**
 * Alias for hasCaptureOperators for compatibility
 */
export const hasCapture = hasCaptureOperators;

/**
 * Get capture metadata from an element
 */
export function getCaptureMetadata(element: ElementWithCapture): import('./types').CaptureMetadata | null {
  const capture = detectCaptureType(element);
  if (!capture) return null;
  return {
    type: capture.type,
    count: capture.count
  };
}