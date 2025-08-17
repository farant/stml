/**
 * Capture operators feature module
 * 
 * This module handles the post-processing of STML documents to implement
 * capture operators:
 * - Forward capture (>) - captures next siblings
 * - Backward capture (<) - captures previous siblings  
 * - Sandwich capture (<=...=>) - captures both neighbors
 * 
 * Processing rules:
 * 1. Left-to-right processing
 * 2. Comments are transparent (not counted as siblings)
 * 3. Capture-then-process: captured operators are processed when reached
 */

import type { AnyStmlNode } from '../../types';
import { hasCaptureOperators } from './detector';
import { processNodeWithCaptures } from './processor';

/**
 * Main entry point for capture operator processing
 * Post-processes a parsed document to handle capture operators
 */
export function processCaptureOperators(node: AnyStmlNode): AnyStmlNode {
  // Only process if there are actually capture operators
  if (!hasCaptureOperators(node)) {
    return node;
  }
  
  return processNodeWithCaptures(node);
}

// Export utilities
export { hasCaptureOperators, hasCapture, getCaptureMetadata } from './detector';
export type { CaptureMetadata, CaptureResult, CaptureContext } from './types';

// Export the text splitting utility (used by tokenizer)
export { shouldSplitTextAtTag } from './utils';