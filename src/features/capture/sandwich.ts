import { NodeType } from '../../types';
import type { AnyStmlNode, ElementNode } from '../../types';
import type { ElementWithCapture } from './types';

interface CaptureMetadata {
  type: 'forward' | 'backward' | 'sandwich';
  count: number;
}

/**
 * Process sandwich capture operator (<=...=>)
 * Captures both previous and next siblings into the element
 */
export function processSandwichCapture(
  element: ElementNode,
  processedSiblings: AnyStmlNode[],
  allSiblings: AnyStmlNode[],
  currentIndex: number,
  processNode: (node: AnyStmlNode, isTemp: boolean) => AnyStmlNode
): {
  processedElement: ElementNode;
  consumedNext: number;
  capturedPrev: AnyStmlNode | null;
} {
  // Capture previous sibling if exists
  const prevNodes: AnyStmlNode[] = [];
  let capturedPrev: AnyStmlNode | null = null;
  
  if (processedSiblings.length > 0) {
    // Find last non-comment sibling
    for (let j = processedSiblings.length - 1; j >= 0; j--) {
      if (processedSiblings[j]!.type !== NodeType.Comment) {
        capturedPrev = processedSiblings[j]!;
        prevNodes.push(capturedPrev);
        break;
      }
    }
  }
  
  // Process next sibling before capturing
  const nextNodes: AnyStmlNode[] = [];
  let consumedNext = 0;
  
  for (let j = currentIndex + 1; j < allSiblings.length; j++) {
    const nextChild = allSiblings[j]!;
    if (nextChild.type !== NodeType.Comment) {
      // Process the sibling first
      const processedNext = processNode(nextChild, false);
      nextNodes.push(processedNext);
      consumedNext = j - currentIndex;
      break;
    }
  }
  
  // Process the element's existing children
  const processedElement: ElementNode = {
    type: NodeType.Element,
    tagName: element.tagName,
    attributes: element.attributes,
    children: element.children.map((child: AnyStmlNode) => processNode(child, false)),
    parent: element.parent,
    isFragment: element.isFragment,
    fragmentId: element.fragmentId,
    isRawContent: element.isRawContent
  };
  
  // Add captured nodes as children
  processedElement.children = [...prevNodes, ...nextNodes, ...processedElement.children];
  
  // Update parent references
  for (const capturedNode of [...prevNodes, ...nextNodes]) {
    capturedNode.parent = processedElement;
  }
  
  return {
    processedElement,
    consumedNext,
    capturedPrev
  };
}