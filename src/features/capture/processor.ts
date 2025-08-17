import { NodeType } from '../../types';
import type { AnyStmlNode, ElementNode } from '../../types';
import type { ElementWithCapture, CaptureMetadata } from './types';
import { processForwardCapture } from './forward';
import { processBackwardCapture } from './backward';
import { processSandwichCapture } from './sandwich';

/**
 * Process a node and its children for capture operators
 */
export function processNodeWithCaptures(node: AnyStmlNode, isTemp: boolean = false): AnyStmlNode {
  if (!('children' in node)) {
    return node;
  }
  
  // Process children recursively and handle captures
  const processedChildren: AnyStmlNode[] = [];
  let i = 0;
  
  while (i < node.children.length) {
    const child = node.children[i]!;
    
    // Skip comments - they're transparent
    if (child.type === NodeType.Comment) {
      processedChildren.push(child);
      i++;
      continue;
    }
    
    // Check if this is a capture operator
    if (child.type === NodeType.Element) {
      const element = child as ElementWithCapture;
      
      // If in temp context and this is sandwich/backward, don't process it
      if (isTemp && (element.__sandwichCapture || element.__backwardCapture)) {
        processedChildren.push(element);
        i++;
        continue;
      }
      
      // Check for forward capture
      if (element.__forwardCapture) {
        const result = processForwardCapture(
          element,
          node.children,
          i,
          processNodeWithCaptures
        );
        
        processedChildren.push(result.element);
        
        // Add remaining processed siblings
        for (const sib of result.remainingSiblings) {
          processedChildren.push(sib);
        }
        
        // Skip the siblings we've consumed
        i = i + result.consumedSiblings + 1;
        continue;
      }
      
      // Check for backward capture
      if (element.__backwardCapture) {
        const processedElement = processBackwardCapture(
          element,
          processedChildren,
          processNodeWithCaptures
        );
        
        // Remove captured nodes from processed (backward capture count)
        const captureCount = element.__backwardCapture || 1;
        for (let j = 0; j < captureCount; j++) {
          processedChildren.pop();
        }
        
        processedChildren.push(processedElement);
        i++;
        continue;
      }
      
      // Check for sandwich capture
      if (element.__sandwichCapture) {
        const result = processSandwichCapture(
          element as ElementNode,
          processedChildren,
          node.children,
          i,
          processNodeWithCaptures
        );
        
        // Remove captured previous node if any
        if (result.capturedPrev) {
          const idx = processedChildren.lastIndexOf(result.capturedPrev);
          if (idx >= 0) {
            processedChildren.splice(idx, 1);
          }
        }
        
        processedChildren.push(result.processedElement);
        i += result.consumedNext + 1;
        continue;
      }
    }
    
    // Regular node - process recursively
    const processedChild = processNodeWithCaptures(child);
    processedChildren.push(processedChild);
    i++;
  }
  
  return {
    ...node,
    children: processedChildren
  } as AnyStmlNode;
}