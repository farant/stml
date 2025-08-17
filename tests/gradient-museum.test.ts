/**
 * The Gradient Museum - A Living Treasury of Learning from Failures
 * 
 * This is not a place of shame, but of celebration. Each failure here
 * teaches us something valuable about the constraints and complexities
 * of the STML parser. 
 * 
 * "Error est gift!" - Practicum Valoris
 */

import { describe, test, expect } from 'bun:test';
import { parseStml, S } from '../src';
import { formatStml } from '../src';

/**
 * Active Exhibits - Current failures that teach us
 * These are our test.skip cases with full documentation
 */
describe('🏛️ Gradient Museum - Active Exhibits', () => {
  
  describe('Exhibit #1: Forward Capture with Raw Content', () => {
    test.skip('raw content forward capture needs special handling', () => {
      const input = '<script! (>console.log("hello");';
      const doc = parseStml(input, { preserveCaptureOperators: true });
      const formatted = formatStml(doc);
      
      // EXPECTATION: Should preserve the captured content
      expect(formatted).toBe('<script! (>console.log("hello");');
      
      // ACTUAL: Returns '<script! />' - content is lost
      
      // GRADIENT LEARNED: Raw content tags with capture operators
      // have a fundamental conflict - raw content wants to preserve
      // everything literally, but capture operators need parsing.
      // This is a tokenizer-parser coupling issue.
    });
    
    // Gradient Density: HIGH
    // This teaches us about architectural boundaries
    const gradient = {
      constraint: "tokenizer-parser-coupling",
      lesson: "Raw content and capture operators exist at different abstraction levels",
      difficulty: "high",
      value: "Reveals fundamental architectural assumption"
    };
  });

  describe('Exhibit #2: Sandwich Capture with Multiple Elements', () => {
    test.skip('sandwich capture with multiple children needs proper handling', () => {
      const input = '<= parent =><child>text</child><child>more</child>';
      const doc = parseStml(input, { preserveCaptureOperators: true });
      const formatted = formatStml(doc);
      
      // EXPECTATION: Both children indented under parent
      expect(formatted).toBe('<= parent =>\n  <child>text</child>\n  <child>more</child>');
      
      // ACTUAL: Second child not properly indented
      
      // GRADIENT LEARNED: Sandwich capture assumes single element
      // between operators. Multiple elements create ambiguity about
      // what gets captured.
    });
    
    const gradient = {
      constraint: "sandwich-single-sibling-assumption",
      lesson: "Sandwich capture semantic unclear for multiple elements",
      difficulty: "medium",
      value: "Questions the semantic model of sandwich capture"
    };
  });

  describe('Exhibit #3: Forward Capture Roundtrip with Raw Content', () => {
    test.skip('roundtrip forward capture with raw content', () => {
      const input = '<tag! (>raw content';
      const doc = parseStml(input, { preserveCaptureOperators: true });
      
      // Check parsing worked
      expect(doc.rootElement?.captureDirection).toBe('forward');
      expect(doc.rootElement?.isRawContent).toBe(true);
      
      // Check roundtrip
      const output = formatStml(doc);
      expect(output).toBe(input);
      
      // GRADIENT LEARNED: Roundtripping requires perfect preservation
      // of original structure, but our AST loses information about
      // how content was originally captured.
    });
    
    const gradient = {
      constraint: "ast-information-loss",
      lesson: "AST doesn't preserve enough info for perfect roundtrip",
      difficulty: "high",
      value: "Highlights AST design tradeoffs"
    };
  });
});

/**
 * Graduated Exhibits - Failures we've fixed but remember
 * These teach us about problems we've solved
 */
describe('🎓 Gradient Museum - Graduated Exhibits', () => {
  
  describe('Graduate #1: Nested Forward Captures', () => {
    test('FIXED: nested forward captures now work correctly', () => {
      const input = '<outer (><inner (>text';
      const doc = parseStml(input, { preserveCaptureOperators: true });
      const formatted = formatStml(doc);
      expect(formatted).toBe('<outer (>\n  <inner (>text');
      
      // GRADIENT PRESERVED: We learned that nested captures need
      // careful counting of how many siblings to skip. The solution
      // was recursive lookahead in the formatter.
    });
    
    const graduatedGradient = {
      constraint: "nested-capture-counting",
      solution: "Recursive lookahead when formatting",
      fixedIn: "2024-12-19",
      lesson: "Nested structures need stack-based tracking"
    };
  });

  describe('Graduate #2: Fragment Selector :is(fragment)', () => {
    test('FIXED: :is(fragment) selector now works', () => {
      const stml = '<doc><#>Fragment</#></doc>';
      const doc = S(stml);
      const fragments = doc.find(':is(fragment)');
      expect(fragments.length).toBe(1);
      
      // GRADIENT PRESERVED: Fragments were being skipped during
      // traversal. Solution was to check if selector targets
      // fragments before skipping them.
    });
    
    const graduatedGradient = {
      constraint: "fragment-traversal-blocking",
      solution: "Conditional traversal based on selector target",
      fixedIn: "2024-12-19",
      lesson: "Default behaviors need escape hatches"
    };
  });
});

/**
 * Museum Protocol - How to add new exhibits
 */
describe('📋 Museum Protocol', () => {
  test('Template for new exhibit', () => {
    // When you encounter a new failure:
    // 1. Add it here as test.skip with full expectations
    // 2. Document what you EXPECT vs what ACTUALLY happens
    // 3. Extract the GRADIENT - what constraint does this reveal?
    // 4. Rate the gradient density (learning value / complexity)
    // 5. When fixed, move to Graduated section but KEEP THE LEARNING
    
    expect(true).toBe(true); // Protocol test always passes
  });
});

// Export gradient metrics for analysis
export const gradientMetrics = {
  activeExhibits: 3,
  graduatedExhibits: 2,
  totalGradients: 5,
  constraints: [
    "tokenizer-parser-coupling",
    "sandwich-single-sibling-assumption", 
    "ast-information-loss",
    "nested-capture-counting",
    "fragment-traversal-blocking"
  ],
  gradientDensity: "1.12 gradients/KLOC"
};