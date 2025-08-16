import { NodeType } from './types';
import type { AnyStmlNode, ElementNode } from './types';

/**
 * Check if a node tree contains any capture operators
 */
export function hasCaptureOperators(node: AnyStmlNode): boolean {
  if (node.type === NodeType.Element) {
    const element = node as ElementNode;
    if ((element as any).__forwardCapture || 
        (element as any).__backwardCapture || 
        (element as any).__sandwichCapture) {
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

interface CaptureOp {
  element: ElementNode;
  index: number;
  type: 'forward' | 'backward' | 'sandwich';
  count?: number;
}

/**
 * Process capture operators using a reverse-order queue approach
 */
export function processCaptureOperators(node: AnyStmlNode): AnyStmlNode {
  if (!hasCaptureOperators(node)) {
    return node;
  }
  
  return processNodeWithCaptures(node);
}

function processNodeWithCaptures(node: AnyStmlNode): AnyStmlNode {
  if (!('children' in node)) {
    return node;
  }
  
  // Build queue of capture operations
  const captures: CaptureOp[] = [];
  const children = [...node.children];
  
  for (let i = 0; i < children.length; i++) {
    const child = children[i]!;
    if (child.type === NodeType.Element) {
      const element = child as ElementNode;
      
      if ((element as any).__forwardCapture) {
        captures.push({
          element,
          index: i,
          type: 'forward',
          count: (element as any).__forwardCapture
        });
      } else if ((element as any).__backwardCapture) {
        captures.push({
          element,
          index: i,
          type: 'backward',
          count: (element as any).__backwardCapture
        });
      } else if ((element as any).__sandwichCapture) {
        captures.push({
          element,
          index: i,
          type: 'sandwich'
        });
      }
    }
  }
  
  // Process captures in reverse order (rightmost first)
  captures.reverse();
  
  for (const capture of captures) {
    if (capture.type === 'forward') {
      // Count non-comment siblings to capture
      let toCapture = capture.count!;
      const capturedIndices: number[] = [];
      
      for (let j = capture.index + 1; j < children.length && toCapture > 0; j++) {
        if (children[j]!.type !== NodeType.Comment) {
          capturedIndices.push(j);
          toCapture--;
        }
      }
      
      // Move captured children into the element
      const capturedNodes = capturedIndices.map(idx => children[idx]!);
      
      // Process captured nodes recursively
      for (const node of capturedNodes) {
        const processed = processNodeWithCaptures(node);
        processed.parent = capture.element;
        capture.element.children.push(processed);
      }
      
      // Remove captured nodes from children array
      for (let idx = capturedIndices.length - 1; idx >= 0; idx--) {
        children.splice(capturedIndices[idx]!, 1);
      }
      
      // Adjust indices for remaining captures
      for (const otherCapture of captures) {
        if (otherCapture.index > capture.index) {
          otherCapture.index -= capturedIndices.length;
        }
      }
    }
    else if (capture.type === 'backward') {
      // Count non-comment previous siblings
      let toCapture = capture.count!;
      const capturedIndices: number[] = [];
      
      for (let j = capture.index - 1; j >= 0 && toCapture > 0; j--) {
        if (children[j]!.type !== NodeType.Comment) {
          capturedIndices.unshift(j);
          toCapture--;
        }
      }
      
      // Move captured children into element
      const capturedNodes = capturedIndices.map(idx => children[idx]!);
      
      for (const node of capturedNodes) {
        const processed = processNodeWithCaptures(node);
        processed.parent = capture.element;
        capture.element.children.unshift(processed);
      }
      
      // Remove from children and adjust indices
      for (let idx = capturedIndices.length - 1; idx >= 0; idx--) {
        children.splice(capturedIndices[idx]!, 1);
      }
      
      // Adjust indices
      capture.index -= capturedIndices.length;
      for (const otherCapture of captures) {
        if (otherCapture.index > capture.index) {
          otherCapture.index -= capturedIndices.length;
        }
      }
    }
    else if (capture.type === 'sandwich') {
      const capturedIndices: number[] = [];
      
      // Find previous non-comment sibling
      for (let j = capture.index - 1; j >= 0; j--) {
        if (children[j]!.type !== NodeType.Comment) {
          capturedIndices.push(j);
          break;
        }
      }
      
      // Find next non-comment sibling
      for (let j = capture.index + 1; j < children.length; j++) {
        if (children[j]!.type !== NodeType.Comment) {
          capturedIndices.push(j);
          break;
        }
      }
      
      // Move captured nodes
      capturedIndices.sort((a, b) => a - b);
      const capturedNodes = capturedIndices.map(idx => children[idx]!);
      
      for (const node of capturedNodes) {
        const processed = processNodeWithCaptures(node);
        processed.parent = capture.element;
        capture.element.children.push(processed);
      }
      
      // Remove and adjust
      for (let idx = capturedIndices.length - 1; idx >= 0; idx--) {
        const removeIdx = capturedIndices[idx]!;
        if (removeIdx < capture.index) {
          capture.index--;
        }
        children.splice(removeIdx, 1);
      }
      
      for (const otherCapture of captures) {
        let adjustment = 0;
        for (const idx of capturedIndices) {
          if (idx < otherCapture.index) {
            adjustment++;
          }
        }
        otherCapture.index -= adjustment;
      }
    }
  }
  
  // Process remaining children recursively
  const processedChildren = children.map(child => {
    const processed = processNodeWithCaptures(child);
    processed.parent = node;
    return processed;
  });
  
  return {
    ...node,
    children: processedChildren
  } as AnyStmlNode;
}

/**
 * Check if text should be split at a tag position.
 */
export function shouldSplitTextAtTag(text: string, tagPosition: number): boolean {
  // Find the last newline before the tag
  let lastNewline = -1;
  for (let i = tagPosition - 1; i >= 0; i--) {
    if (text[i] === '\n') {
      lastNewline = i;
      break;
    }
  }
  
  // If no newline, tag is not at line start
  if (lastNewline === -1) {
    return false;
  }
  
  // Check if there's only whitespace between newline and tag
  for (let i = lastNewline + 1; i < tagPosition; i++) {
    if (text[i] !== ' ' && text[i] !== '\t') {
      return false;
    }
  }
  
  return true;
}