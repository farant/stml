/**
 * Forward capture handler - "capture-avant-patient"
 * Handles the (> operator that captures following siblings
 */

import { NodeType } from '../../types';
import type { AnyStmlNode, ElementNode } from '../../types';
import type { ElementWithCapture } from './types';
import { isComment } from './detector';

/**
 * Process forward capture operator
 * Captures N non-comment siblings after the element
 */
export function processForwardCapture(
  element: ElementWithCapture,
  siblings: AnyStmlNode[],
  currentIndex: number,
  processNode: (node: AnyStmlNode, isTemp?: boolean) => AnyStmlNode
): {
  element: ElementNode;
  consumedSiblings: number;
  remainingSiblings: AnyStmlNode[];
} {
  const captureCount = element.__forwardCapture || 0;
  
  // Calculate how many raw siblings we need (including comments)
  let rawSiblingsNeeded = 0;
  let nonCommentCount = 0;
  
  for (let j = currentIndex + 1; j < siblings.length && nonCommentCount < captureCount; j++) {
    rawSiblingsNeeded++;
    if (!isComment(siblings[j]!)) {
      nonCommentCount++;
    }
  }
  
  // Process the siblings we'll capture
  const processedSiblings: AnyStmlNode[] = [];
  for (let j = 0; j < rawSiblingsNeeded && (currentIndex + 1 + j) < siblings.length; j++) {
    const sibling = siblings[currentIndex + 1 + j]!;
    const processed = processNode(sibling, true);
    processedSiblings.push(processed);
  }
  
  // Update parent refs temporarily
  const parent = element.parent;
  if (parent) {
    for (const sib of processedSiblings) {
      sib.parent = parent;
    }
  }
  
  // Capture appropriate number of non-comment siblings
  const toCapture: AnyStmlNode[] = [];
  let capturedCount = 0;
  
  for (const sib of processedSiblings) {
    if (capturedCount >= captureCount) break;
    if (!isComment(sib)) {
      toCapture.push(sib);
      capturedCount++;
    }
  }
  
  // Create processed element with captured children
  const processedElement: ElementNode = {
    type: element.type,
    tagName: element.tagName,
    attributes: element.attributes,
    children: [...element.children, ...toCapture],
    parent: element.parent,
    isFragment: element.isFragment,
    fragmentId: element.fragmentId,
    isRawContent: element.isRawContent,
    namespacePrefix: element.namespacePrefix,
    captureDirection: element.captureDirection,
    captureCount: element.captureCount
  };
  
  // Update parent refs for captured nodes
  for (const child of toCapture) {
    child.parent = processedElement;
  }
  
  // Process element's original children
  processedElement.children = processedElement.children.map(child => processNode(child));
  
  // Get uncaptured processed siblings
  const uncaptured = processedSiblings.filter(s => !toCapture.includes(s));
  
  return {
    element: processedElement,
    consumedSiblings: rawSiblingsNeeded,
    remainingSiblings: uncaptured
  };
}