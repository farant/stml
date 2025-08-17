/**
 * Whitespace utilities for formatting
 * "invisible-wright-crucial" - Eigenprairie
 * Handles dedenting, trimming, and smart spacing
 */

import { NodeType } from '../../types';
import type { AnyStmlNode, TextNode } from '../../types';

/**
 * Smart trim that preserves relative indentation
 */
export function smartTrim(text: string, preserveWhitespace: boolean = false): string {
  if (preserveWhitespace) {
    return text;
  }
  
  const lines = text.split('\n');
  
  // Find minimum indentation (excluding empty lines)
  let minIndent = Infinity;
  for (const line of lines) {
    if (line.trim()) {
      const indent = line.match(/^(\s*)/)?.[1]?.length || 0;
      minIndent = Math.min(minIndent, indent);
    }
  }
  
  // Remove common indentation
  if (minIndent < Infinity && minIndent > 0) {
    return lines
      .map(line => line.trim() ? line.substring(minIndent) : line)
      .join('\n')
      .trim();
  }
  
  return text.trim();
}

/**
 * Smart dedent for raw content
 * Preserves relative indentation while removing common leading whitespace
 */
export function smartDedent(text: string): string {
  const lines = text.split('\n');
  
  // Skip empty leading/trailing lines
  let start = 0;
  let end = lines.length - 1;
  
  while (start < lines.length && lines[start]!.trim() === '') start++;
  while (end >= 0 && lines[end]!.trim() === '') end--;
  
  if (start > end) return '';
  
  const contentLines = lines.slice(start, end + 1);
  
  // Find minimum indentation
  let minIndent = Infinity;
  for (const line of contentLines) {
    if (line.trim()) {
      const indent = line.match(/^(\s*)/)?.[1]?.length || 0;
      minIndent = Math.min(minIndent, indent);
    }
  }
  
  // Remove common indentation
  if (minIndent < Infinity && minIndent > 0) {
    return contentLines
      .map(line => line.trim() ? line.substring(minIndent) : '')
      .join('\n');
  }
  
  return contentLines.join('\n');
}

/**
 * Check if a node is a blank line (empty text node)
 */
export function isBlankLine(node: AnyStmlNode): boolean {
  return node.type === NodeType.Text && node.content.trim() === '';
}

/**
 * Check if a node is "special" and needs blank lines around it
 */
export function isSpecialElement(node: AnyStmlNode): boolean {
  // Fragments and transclusions are "special" elements that need blank lines around them
  if (node.type === NodeType.Transclusion) return true;
  if (node.type === NodeType.Element) {
    return (node as any).isFragment === true;
  }
  return false;
}

/**
 * Format text content with smart whitespace handling
 */
export function formatTextContent(
  node: TextNode,
  depth: number,
  options: {
    indent: string;
    preserveWhitespace?: boolean;
    inRawContent?: boolean;
  },
  previousNode?: AnyStmlNode,
  nextNode?: AnyStmlNode
): string {
  const { indent, preserveWhitespace, inRawContent } = options;
  
  if (inRawContent) {
    // In raw content, use smart dedenting to preserve structure
    return smartDedent(node.content);
  }
  
  const trimmed = smartTrim(node.content, preserveWhitespace);
  
  if (trimmed === '') {
    // This is a blank line - preserve it in certain contexts
    if (previousNode && nextNode) {
      // Check if this blank line is between special elements
      if (isSpecialElement(previousNode) || isSpecialElement(nextNode)) {
        return ''; // Preserve the blank line
      }
    }
    return ''; // Skip other blank lines
  }
  
  // Apply indentation
  const indentStr = indent.repeat(depth);
  return trimmed.split('\n')
    .map(line => line.trim() ? indentStr + line : '')
    .join('\n');
}

/**
 * Calculate proper indentation for multiline content
 */
export function indentMultiline(
  content: string,
  depth: number,
  indent: string
): string {
  const indentStr = indent.repeat(depth);
  return content.split('\n')
    .map((line, i) => {
      if (i === 0) return line; // First line already indented
      return line.trim() ? indentStr + line : '';
    })
    .join('\n');
}