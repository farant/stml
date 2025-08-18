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
      
      // If in temp context and this is sandwich/backward, don't process it
      if (isTemp && ((element as any).__sandwichCapture || (element as any).__backwardCapture)) {
        processedChildren.push(element);
        i++;
        continue;
      }
      
      // Check for forward capture
      if ((element as any).__forwardCapture) {
        const captureCount = (element as any).__forwardCapture as number;
        
        // Note: Raw content tags with forward capture are handled at the tokenizer level
        // They don't reach this point with __forwardCapture set
        
        // Regular forward capture logic for non-raw tags
        // Calculate how many raw siblings we need to process
        // We need to account for nested captures that will consume siblings
        let rawSiblingsNeeded = 0;
        let effectiveCount = 0;
        let idx = i + 1;
        
        while (idx < node.children.length && effectiveCount < captureCount) {
          const sib = node.children[idx]!;
          
          if (sib.type === NodeType.Comment) {
            rawSiblingsNeeded++;
            idx++;
            continue;
          }
          
          // This is a non-comment sibling
          rawSiblingsNeeded++;
          effectiveCount++;
          
          // Check if this sibling will consume additional siblings
          if (sib.type === NodeType.Element && (sib as any).__forwardCapture) {
            const consumeCount = (sib as any).__forwardCapture as number;
            // Count how many siblings this will consume
            let consumed = 0;
            let scanIdx = idx + 1;
            while (scanIdx < node.children.length && consumed < consumeCount) {
              if (node.children[scanIdx]!.type !== NodeType.Comment) {
                consumed++;
                rawSiblingsNeeded++;
              }
              scanIdx++;
            }
            idx = scanIdx;
          } else {
            idx++;
          }
        }
        
        // Collect the siblings we need to process
        const toProcess: AnyStmlNode[] = [];
        for (let j = i + 1; j <= i + rawSiblingsNeeded && j < node.children.length; j++) {
          toProcess.push(node.children[j]!);
        }
        
        // Collect remaining siblings
        const remaining: AnyStmlNode[] = [];
        for (let j = i + rawSiblingsNeeded + 1; j < node.children.length; j++) {
          remaining.push(node.children[j]!);
        }
        
        // Process the siblings that will be involved
        let processedSiblings = toProcess;
        if (toProcess.length > 0) {
          const tempDoc: any = {
            type: NodeType.Document,
            children: toProcess
          };
          for (const sib of toProcess) {
            sib.parent = tempDoc;
          }
          
          // Process with isTemp=true to prevent sandwich/backward from processing
          const processedDoc = processNodeWithCaptures(tempDoc, true);
          processedSiblings = 'children' in processedDoc ? processedDoc.children : [];
          
          // Restore parent references
          for (const sib of processedSiblings) {
            sib.parent = node;
          }
        }
        
        // Now capture the appropriate number of processed siblings
        const toCapture: AnyStmlNode[] = [];
        let capturedCount = 0;
        for (const sib of processedSiblings) {
          if (capturedCount >= captureCount) break;
          if (sib.type !== NodeType.Comment) {
            toCapture.push(sib);
            capturedCount++;
          }
        }
        
        // Create processed element with captured children
        // IMPORTANT: We KEEP captureDirection/captureCount metadata
        // so the formatter knows how to output the capture syntax
        const processedElement: ElementNode = {
          type: element.type,
          tagName: element.tagName,
          attributes: element.attributes,
          children: [...element.children, ...toCapture],
          parent: element.parent,
          isFragment: element.isFragment,
          fragmentId: element.fragmentId,
          isRawContent: element.isRawContent,
          namespace: element.namespace,
          namespacePrefix: element.namespacePrefix,
          captureDirection: element.captureDirection,
          captureCount: element.captureCount
        };
        
        // Update parent refs for captured nodes
        for (const child of toCapture) {
          child.parent = processedElement;
        }
        
        // Get uncaptured processed siblings
        const uncaptured = processedSiblings.filter(s => !toCapture.includes(s));
        
        // Process element's original children
        processedElement.children = processedElement.children.map(child => processNodeWithCaptures(child, isTemp));
        
        processedChildren.push(processedElement);
        
        // Add uncaptured processed siblings
        for (const sib of uncaptured) {
          processedChildren.push(sib);
        }
        // Don't process remaining siblings here - let the main loop handle them
        
        // Skip only the siblings we've consumed (processed)
        i = i + rawSiblingsNeeded + 1;
        continue;
      }
      
      // Check for backward capture
      if ((element as any).__backwardCapture) {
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
        
        // Keep capture metadata for formatter to use
        // Only clear the internal processing marker
        delete (element as any).__backwardCapture;
        
        // Process the element
        const processedElement = processNodeWithCaptures(element);
        processedChildren.push(processedElement);
        i++;
        continue;
      }
      
      // Check for sandwich capture
      if ((element as any).__sandwichCapture) {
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
        // KEEP capture metadata for formatter
        const processedElement: ElementNode = {
          type: element.type,
          tagName: element.tagName,
          attributes: element.attributes,
          children: element.children.map(child => processNodeWithCaptures(child)),
          parent: element.parent,
          isFragment: element.isFragment,
          fragmentId: element.fragmentId,
          isRawContent: element.isRawContent,
          namespace: element.namespace,
          namespacePrefix: element.namespacePrefix,
          captureDirection: element.captureDirection,
          captureCount: element.captureCount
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
  
  // For Document nodes, we need to rebuild rootElement reference
  if (node.type === NodeType.Document) {
    const processedDoc = {
      ...node,
      children: processedChildren,
      rootElement: undefined as ElementNode | undefined
    };
    
    // Find new root element
    for (const child of processedChildren) {
      if (child.type === NodeType.Element) {
        processedDoc.rootElement = child as ElementNode;
        break;
      }
    }
    
    return processedDoc as AnyStmlNode;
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