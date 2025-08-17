/**
 * Shared types for the capture feature module
 * The "terroir-contrat" that defines our interfaces
 */

import type { AnyStmlNode, ElementNode } from '../../types';

export interface CaptureContext {
  node: AnyStmlNode;
  isTemp?: boolean;
}

export interface CaptureOperator {
  type: 'forward' | 'backward' | 'sandwich';
  element: ElementNode;
  count: number;
}

export interface CaptureResult {
  processed: boolean;
  node: AnyStmlNode;
  siblingsCaptured?: number;
}

// Capture operator flags used during parsing
export interface CaptureFlags {
  __forwardCapture?: number;
  __backwardCapture?: number;
  __sandwichCapture?: boolean;
}

export type ElementWithCapture = ElementNode & CaptureFlags;

// CaptureMetadata for compatibility
export interface CaptureMetadata {
  type: 'forward' | 'backward' | 'sandwich';
  count: number;
}