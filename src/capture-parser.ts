import { NodeType } from './types';
import type { AnyStmlNode, ElementNode, TextNode, CommentNode } from './types';

/**
 * Check if a node tree contains any capture operators
 */
function hasCaptureOperators(node: AnyStmlNode): boolean {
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

/**
 * Post-processes a parsed document to handle capture operators.
 * This processes forward capture (>), backward capture (<)), and sandwich (<=...=>) operators.
 * 
 * Processing rules:
 * 1. Left-to-right processing
 * 2. Comments are transparent (not counted as siblings)
 * 3. Capture-then-process: captured operators are processed when reached
 */
export function processCaptureOperators(node: AnyStmlNode): AnyStmlNode {
  // Only process if there are actually capture operators
  if (!hasCaptureOperators(node)) {
    return node;
  }
  
  return processNodeWithCaptures(node);
}

function processNodeWithCaptures(node: AnyStmlNode, isTemp: boolean = false): AnyStmlNode {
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
      const element = child as ElementNode;
      
      // Check for forward capture
      if ((element as any).__forwardCapture) {
        const captureCount = (element as any).__forwardCapture as number;
        
        // Capture next siblings directly
        const captured = captureNextSiblings(node.children, i + 1, captureCount);
        
        // Create processed element with captured children
        const processedElement: ElementNode = {
          type: element.type,
          tagName: element.tagName,
          attributes: element.attributes,
          children: [...element.children],
          parent: element.parent,
          isFragment: element.isFragment,
          fragmentId: element.fragmentId,
          isRawContent: element.isRawContent
        };
        
        // Add captured nodes and set parent refs
        for (const capturedNode of captured.nodes) {
          // Process the captured node recursively
          const processed = processNodeWithCaptures(capturedNode, isTemp);
          processed.parent = processedElement;
          processedElement.children.push(processed);
        }
        
        // Process element's original children
        processedElement.children = processedElement.children.map(child => processNodeWithCaptures(child, isTemp));
        
        processedChildren.push(processedElement);
        
        // Skip the captured nodes
        i = captured.nextIndex;
        continue;
      }
      
      // Check for backward capture (skip if in temp context)
      if (!isTemp && (element as any).__backwardCapture) {
        const captureCount = (element as any).__backwardCapture as number;
        const captured = capturePreviousSiblings(processedChildren, captureCount);
        
        // Remove captured nodes from processed
        for (let j = 0; j < captured.nodes.length; j++) {
          processedChildren.pop();
        }
        
        // Add captured nodes as children (in document order)
        element.children = [...captured.nodes, ...element.children];
        
        // Update parent references
        for (const capturedNode of captured.nodes) {
          capturedNode.parent = element;
        }
        
        // Process the element
        const processedElement = processNodeWithCaptures(element);
        processedChildren.push(processedElement);
        i++;
        continue;
      }
      
      // Check for sandwich capture (skip if in temp context)
      if (!isTemp && (element as any).__sandwichCapture) {
        // Capture previous sibling if exists
        const prevNodes: AnyStmlNode[] = [];
        if (processedChildren.length > 0) {
          // Find last non-comment sibling
          for (let j = processedChildren.length - 1; j >= 0; j--) {
            if (processedChildren[j]!.type !== NodeType.Comment) {
              prevNodes.push(processedChildren[j]!);
              processedChildren.splice(j, 1);
              break;
            }
          }
        }
        
        // Process next sibling before capturing
        const nextNodes: AnyStmlNode[] = [];
        for (let j = i + 1; j < node.children.length; j++) {
          const nextChild = node.children[j]!;
          if (nextChild.type !== NodeType.Comment) {
            // Process the sibling first
            const processedNext = processNodeWithCaptures(nextChild);
            nextNodes.push(processedNext);
            i = j;  // Will increment at loop end
            break;
          }
        }
        
        // Process the element's existing children
        const processedElement: ElementNode = {
          type: element.type,
          tagName: element.tagName,
          attributes: element.attributes,
          children: element.children.map(child => processNodeWithCaptures(child)),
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
        
        processedChildren.push(processedElement);
        i++;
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

/**
 * Capture next N non-comment siblings
 */
function captureNextSiblings(
  siblings: AnyStmlNode[], 
  startIndex: number, 
  count: number
): { nodes: AnyStmlNode[], nextIndex: number } {
  const captured: AnyStmlNode[] = [];
  let index = startIndex;
  let capturedCount = 0;
  
  while (index < siblings.length && capturedCount < count) {
    const sibling = siblings[index]!;
    
    // Skip comments - they're transparent
    if (sibling.type === NodeType.Comment) {
      index++;
      continue;
    }
    
    captured.push(sibling);
    capturedCount++;
    index++;
  }
  
  return { nodes: captured, nextIndex: index };
}

/**
 * Capture previous N non-comment siblings from already processed nodes
 */
function capturePreviousSiblings(
  processedNodes: AnyStmlNode[], 
  count: number
): { nodes: AnyStmlNode[] } {
  const captured: AnyStmlNode[] = [];
  let capturedCount = 0;
  
  // Work backwards through processed nodes
  for (let i = processedNodes.length - 1; i >= 0 && capturedCount < count; i--) {
    const node = processedNodes[i]!;
    
    // Skip comments
    if (node.type === NodeType.Comment) {
      continue;
    }
    
    captured.unshift(node);  // Add to front to maintain document order
    capturedCount++;
  }
  
  return { nodes: captured };
}

/**
 * Check if text should be split at a tag position.
 * Tags at line start (even indented) create new siblings.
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