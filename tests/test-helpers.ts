import { describe, test, expect } from 'bun:test';
import { parseStml, formatStml, formatXml, toStmlString } from '../src';
import type { DocumentNode } from '../src/types';

export interface StmlTestCase {
  name: string;
  input: string;
  expected: {
    // AST validation - can be a function or partial object match
    ast?: ((doc: DocumentNode) => void) | Partial<DocumentNode>;
    // Exact round-trip preservation
    roundtrip?: string;
    // Formatted output with transformations
    formatted?: string;
    // XML serialization
    xml?: string;
  };
  // Optional: mark specific modes to skip
  skip?: ('ast' | 'roundtrip' | 'formatted' | 'xml')[];
  // Optional: mark test as only (for debugging)
  only?: boolean;
}

export interface TestSuiteOptions {
  // Default expectations for all tests in suite
  defaultSkip?: ('ast' | 'roundtrip' | 'formatted' | 'xml')[];
  // Whether to run tests in parallel
  parallel?: boolean;
}

/**
 * Run a suite of STML tests with all four output modes
 * This creates a "prairie-quartet" of validations for each test case
 */
export function runStmlTestSuite(
  suiteName: string, 
  cases: StmlTestCase[],
  options: TestSuiteOptions = {}
) {
  describe(suiteName, () => {
    for (const testCase of cases) {
      const testFn = testCase.only ? test.only : test;
      const skip = [...(options.defaultSkip || []), ...(testCase.skip || [])];
      
      // AST Structure Test
      if (!skip.includes('ast') && testCase.expected.ast) {
        testFn(`${testCase.name} - AST structure`, () => {
          const doc = parseStml(testCase.input);
          
          if (typeof testCase.expected.ast === 'function') {
            // Custom validation function
            testCase.expected.ast(doc);
          } else {
            // Partial object matching
            expect(doc).toMatchObject(testCase.expected.ast!);
          }
        });
      }
      
      // Round-trip Preservation Test
      if (!skip.includes('roundtrip')) {
        testFn(`${testCase.name} - round-trip preservation`, () => {
          // Parse normally (process captures into tree)
          const doc = parseStml(testCase.input);
          
          // Format as STML - reconstructs capture operators from metadata
          const output = formatStml(doc);
          
          // For exact preservation, would use originalMarkup()
          // But here we test that parse->format produces equivalent STML
          const expected = testCase.expected.roundtrip || testCase.input;
          expect(output).toBe(expected);
        });
      }
      
      // Formatted Output Test
      if (!skip.includes('formatted') && testCase.expected.formatted !== undefined) {
        testFn(`${testCase.name} - formatted output`, () => {
          // Parse normally (processes capture operators into tree)
          const doc = parseStml(testCase.input);
          
          // Format as STML - should reconstruct capture operators
          // STML always includes capture operators (they're part of the syntax)
          const output = formatStml(doc);
          
          expect(output).toBe(testCase.expected.formatted!);
        });
      }
      
      // XML Serialization Test
      if (!skip.includes('xml') && testCase.expected.xml !== undefined) {
        testFn(`${testCase.name} - XML output`, () => {
          const doc = parseStml(testCase.input);
          const output = formatXml(doc);
          
          expect(output).toBe(testCase.expected.xml!);
        });
      }
    }
  });
}

/**
 * Helper to create test cases with smart defaults
 */
export function createTestCase(
  name: string,
  input: string,
  expectations: Partial<StmlTestCase['expected']> = {}
): StmlTestCase {
  return {
    name,
    input,
    expected: {
      // By default, roundtrip should preserve input exactly
      roundtrip: input,
      ...expectations
    }
  };
}

/**
 * Helper for testing error conditions
 */
export function testStmlError(
  name: string,
  input: string,
  expectedError: string | RegExp
) {
  test(name, () => {
    expect(() => parseStml(input)).toThrow(expectedError);
  });
}

/**
 * Helper to validate AST node properties
 */
export function expectNode(node: any) {
  return {
    toHaveType(type: string) {
      expect(node?.type).toBe(type);
      return this;
    },
    toHaveTag(tag: string) {
      expect(node?.tagName).toBe(tag);
      return this;
    },
    toHaveAttribute(name: string, value?: string) {
      expect(node?.attributes).toHaveProperty(name);
      if (value !== undefined) {
        expect(node?.attributes[name]).toBe(value);
      }
      return this;
    },
    toHaveChildren(count: number) {
      expect(node?.children?.length).toBe(count);
      return this;
    },
    toHaveCaptureDirection(direction: string) {
      expect(node?.captureDirection).toBe(direction);
      return this;
    },
    toHaveCaptureCount(count: number) {
      expect(node?.captureCount).toBe(count);
      return this;
    }
  };
}