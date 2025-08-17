/**
 * Capture processor for formatter
 * Handles the complex logic of formatting with capture operators
 * "système-cohérent" - Eigenprairie
 */

import { NodeType } from '../../types';
import type { AnyStmlNode, ElementNode } from '../../types';

export interface CaptureContext {
  skipCaptureLogic?: boolean;
  depth: number;
  formatNode: (node: AnyStmlNode, depth: number, prev?: AnyStmlNode, next?: AnyStmlNode) => string;
}

/**
 * Calculate how many siblings to skip when formatting children with captures
 */
export function calculateCaptureSkip(
  children: AnyStmlNode[],
  currentIndex: number,
  element: ElementNode
): number {
  if (!element.captureDirection || element.children.length > 0) {
    return 0;
  }

  if (element.captureDirection !== 'forward' && element.captureDirection !== 'sandwich') {
    return 0;
  }

  const captureCount = element.captureCount || 1;
  
  // For forward/sandwich capture, we need to skip the captured siblings
  // But also check if those siblings have their own captures
  let totalSkip = 0;
  let checkIndex = currentIndex + 1;
  let remainingCaptures = captureCount;
  
  while (remainingCaptures > 0 && checkIndex < children.length) {
    const siblingNode = children[checkIndex];
    totalSkip++;
    remainingCaptures--;
    
    // If this sibling also has forward capture, we need to skip its captures too
    if (siblingNode?.type === NodeType.Element) {
      const siblingElement = siblingNode as ElementNode;
      if (siblingElement.captureDirection === 'forward' && siblingElement.children.length === 0) {
        const siblingCaptureCount = siblingElement.captureCount || 1;
        // Skip the siblings that this element would capture
        for (let j = 0; j < siblingCaptureCount && checkIndex + 1 < children.length; j++) {
          checkIndex++;
          totalSkip++;
        }
      }
    }
    
    checkIndex++;
  }
  
  return totalSkip;
}

/**
 * Format children with capture operator logic
 */
export function formatChildrenWithCapture(
  children: AnyStmlNode[],
  context: CaptureContext
): string[] {
  const formatted: string[] = [];
  let skipCount = 0;
  
  for (let i = 0; i < children.length; i++) {
    if (skipCount > 0) {
      skipCount--;
      continue;
    }
    
    const child = children[i];
    const previousNode = i > 0 ? children[i - 1] : undefined;
    const nextNode = i < children.length - 1 ? children[i + 1] : undefined;
    
    // Check if this is a capture element that will consume the next sibling(s)
    // But only if we're not already inside a capture context
    if (!context.skipCaptureLogic && child?.type === NodeType.Element) {
      const element = child as ElementNode;
      skipCount = calculateCaptureSkip(children, i, element);
    }
    
    if (child) {
      const formattedChild = context.formatNode(child, context.depth, previousNode, nextNode);
      if (formattedChild !== '') {
        formatted.push(formattedChild);
      }
    }
  }
  
  return formatted;
}

/**
 * Format captured content (for use inside capture operators)
 * This doesn't apply capture skipping logic
 */
export function formatCapturedContent(
  content: AnyStmlNode[],
  context: CaptureContext
): string[] {
  const formatted: string[] = [];
  
  for (let i = 0; i < content.length; i++) {
    const child = content[i];
    if (!child) continue;
    
    const previousNode = i > 0 ? content[i - 1] : undefined;
    const nextNode = i < content.length - 1 ? content[i + 1] : undefined;
    
    const formattedChild = context.formatNode(child, context.depth, previousNode, nextNode);
    if (formattedChild !== '') {
      formatted.push(formattedChild);
    }
  }
  
  return formatted;
}

/**
 * Format a capture element (forward, backward, or sandwich)
 */
export function formatCaptureElement(
  node: ElementNode,
  context: CaptureContext & { 
    indent: string; 
    newline: string;
    formatAttributes: (node: ElementNode, depth: number) => string;
  }
): string {
  const { indent, newline } = context;
  const indentStr = indent.repeat(context.depth);
  const tagName = `${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}${node.isRawContent ? '!' : ''}`;
  const attrs = context.formatAttributes(node, context.depth);
  const captureCount = node.captureCount || 1;
  
  // Determine captured content
  let capturedContent: AnyStmlNode[] = [];
  const parent = node.parent;
  
  if (parent && 'children' in parent) {
    const nodeIndex = parent.children.indexOf(node);
    
    if (node.captureDirection === 'forward' && nodeIndex >= 0) {
      // Capture next siblings
      for (let i = 1; i <= captureCount && nodeIndex + i < parent.children.length; i++) {
        const sibling = parent.children[nodeIndex + i];
        if (sibling) capturedContent.push(sibling);
      }
    } else if (node.captureDirection === 'backward' && nodeIndex >= 0) {
      // Capture previous siblings
      for (let i = 1; i <= captureCount && nodeIndex - i >= 0; i++) {
        const sibling = parent.children[nodeIndex - i];
        if (sibling) capturedContent.unshift(sibling); // Add to front
      }
    } else if (node.captureDirection === 'sandwich' && nodeIndex >= 0) {
      // Capture both neighbors
      if (nodeIndex > 0) {
        const prev = parent.children[nodeIndex - 1];
        if (prev) capturedContent.push(prev);
      }
      if (nodeIndex < parent.children.length - 1) {
        const next = parent.children[nodeIndex + 1];
        if (next) capturedContent.push(next);
      }
    }
  }
  
  // Format based on capture type
  if (node.captureDirection === 'forward') {
    const captureOp = '('.repeat(captureCount) + '>';
    if (capturedContent.length === 0) {
      return `${indentStr}<${tagName}${attrs} ${captureOp}`;
    }
    const formatted = formatCapturedContent(capturedContent, {
      ...context,
      depth: context.depth + 1
    });
    return `${indentStr}<${tagName}${attrs} ${captureOp}${formatted.join('')}`;
  } else if (node.captureDirection === 'backward') {
    const captureOp = '<' + ')'.repeat(captureCount);
    if (node.children.length === 0) {
      return `${indentStr}${captureOp} ${tagName}${attrs}>`;
    }
    const children = formatChildrenWithCapture(node.children, {
      ...context,
      depth: context.depth + 1,
      skipCaptureLogic: true
    });
    return `${indentStr}${captureOp} ${tagName}${attrs}>${newline}${children.join(newline)}`;
  } else if (node.captureDirection === 'sandwich') {
    const openOp = '<=';
    const closeOp = '=>';
    if (capturedContent.length === 0) {
      return `${indentStr}${openOp} ${tagName}${attrs} ${closeOp}`;
    }
    const formatted = formatCapturedContent(capturedContent, {
      ...context, 
      depth: context.depth + 1
    });
    return `${indentStr}${openOp} ${tagName}${attrs} ${closeOp}${newline}${formatted.join(newline)}`;
  }
  
  return '';
}