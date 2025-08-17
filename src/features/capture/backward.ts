/**
 * Backward capture handler - "capture-arrière-sage"
 * Handles the <) operator that captures previous siblings
 */

import { NodeType } from '../../types';
import type { AnyStmlNode, ElementNode } from '../../types';
import type { ElementWithCapture } from './types';
import { isComment } from './detector';

/**
 * Capture previous non-comment siblings
 */
export function capturePreviousSiblings(
  processedSiblings: AnyStmlNode[],
  count: number
): {
  nodes: AnyStmlNode[];
  capturedCount: number;
} {
  const captured: AnyStmlNode[] = [];
  let capturedCount = 0;
  
  // Work backwards through processed siblings
  for (let i = processedSiblings.length - 1; i >= 0 && capturedCount < count; i--) {
    const sibling = processedSiblings[i]!;
    if (!isComment(sibling)) {
      captured.unshift(sibling); // Add to front to maintain order
      capturedCount++;
    }
  }
  
  return { nodes: captured, capturedCount };
}

/**
 * Process backward capture operator
 */
export function processBackwardCapture(
  element: ElementWithCapture,
  processedSiblings: AnyStmlNode[],
  processNode: (node: AnyStmlNode, isTemp?: boolean) => AnyStmlNode
): ElementNode {
  const captureCount = element.__backwardCapture || 0;
  const captured = capturePreviousSiblings(processedSiblings, captureCount);
  
  // Remove captured nodes from processed siblings
  for (let j = 0; j < captured.nodes.length; j++) {
    processedSiblings.pop();
  }
  
  // Create new element with captured nodes as children (in document order)
  const processedElement: ElementNode = {
    type: element.type,
    tagName: element.tagName,
    attributes: element.attributes,
    children: [...captured.nodes, ...element.children],
    parent: element.parent,
    isFragment: element.isFragment,
    fragmentId: element.fragmentId,
    isRawContent: element.isRawContent,
    namespacePrefix: element.namespacePrefix,
    captureDirection: element.captureDirection,
    captureCount: element.captureCount
  };
  
  // Update parent references
  for (const capturedNode of captured.nodes) {
    capturedNode.parent = processedElement;
  }
  
  // Process children
  processedElement.children = processedElement.children.map(child => processNode(child));
  
  return processedElement;
}