/**
 * Test Mode Definitions
 * Based on eigenprairie's quaternary test pattern and practicum-valoris's coordinate systems
 */

import { parseStml, formatStml, formatXml } from '../src';
import type { DocumentNode } from '../src/types';

export interface TestModes {
  ast: (input: string) => any;
  roundtrip: (input: string) => string;
  formatted: (input: string) => string;
  xml: (input: string) => string;
}

/**
 * Four coordinate systems for STML testing:
 * 1. AST - The parsed structure (truth-as-tree)
 * 2. Roundtrip - Exact preservation (veritas-preservata)
 * 3. Formatted - Clean/transformed output (beautified-truth)
 * 4. XML - Universal interchange format (lingua-franca)
 */
export const testModes: TestModes = {
  // AST mode - returns the parsed document structure
  ast: (input: string) => {
    const doc = parseStml(input);
    return doc;
  },

  // Roundtrip mode - preserves exact syntax including capture operators
  roundtrip: (input: string) => {
    const doc = parseStml(input);
    return formatStml(doc, { 
      mode: 'stml'
    });
  },

  // Formatted mode - clean output with transformations applied
  formatted: (input: string) => {
    const doc = parseStml(input);
    return formatStml(doc, {
      mode: 'stml',
      // Auto-forward-capture is applied by default in STML mode
    });
  },

  // XML mode - standard XML output
  xml: (input: string) => {
    const doc = parseStml(input);
    return formatXml(doc);
  }
};

/**
 * Test case structure supporting all four modes
 */
export interface StmlTestCase {
  name: string;
  input: string;
  expected: {
    ast?: any;  // Expected AST structure (partial match)
    roundtrip?: string;  // Expected roundtrip output
    formatted?: string;  // Expected formatted output
    xml?: string;  // Expected XML output
  };
  invariants?: {
    // Properties that MUST hold across ALL modes
    elementCount?: number;
    textContent?: string;
    attributes?: Record<string, string>;
  };
  constraint?: string;  // What specific parser constraint this tests
  gradient?: {  // What we learn from this test
    difficulty: 'low' | 'medium' | 'high';
    lesson: string;
    architecturalBoundary?: string;
  };
}

/**
 * Run a test case in all applicable modes
 */
export function runTestCase(testCase: StmlTestCase) {
  const results: Record<string, any> = {};
  
  // Run each mode if expected output is provided
  if (testCase.expected.ast !== undefined) {
    results.ast = testModes.ast(testCase.input);
  }
  
  if (testCase.expected.roundtrip !== undefined) {
    results.roundtrip = testModes.roundtrip(testCase.input);
  }
  
  if (testCase.expected.formatted !== undefined) {
    results.formatted = testModes.formatted(testCase.input);
  }
  
  if (testCase.expected.xml !== undefined) {
    results.xml = testModes.xml(testCase.input);
  }
  
  return results;
}

/**
 * Verify semantic equivalence between two STML strings
 * (They should produce the same AST structure)
 */
export function verifySemanticEquivalence(stml1: string, stml2: string): boolean {
  const doc1 = parseStml(stml1);
  const doc2 = parseStml(stml2);
  
  // Compare essential structure (ignoring formatting differences)
  return JSON.stringify(extractSemantics(doc1)) === JSON.stringify(extractSemantics(doc2));
}

function extractSemantics(doc: DocumentNode): any {
  // Extract semantic structure, ignoring formatting details
  // This is a simplified version - real implementation would be more thorough
  return {
    type: doc.type,
    rootElement: doc.rootElement ? {
      tagName: doc.rootElement.tagName,
      attributes: Array.from(doc.rootElement.attributes.entries()),
      childCount: doc.rootElement.children.length
    } : null
  };
}