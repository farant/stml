import { expect } from 'bun:test';
import { runStmlTestSuite, createTestCase, expectNode } from './test-helpers';
import type { StmlTestCase } from './test-helpers';

// Define test cases with all four modes
const forwardCaptureTests: StmlTestCase[] = [
  {
    name: 'basic single node capture',
    input: '<div (><span>hello</span>',
    expected: {
      // AST validation - when parsed without preservation, capture is processed
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('div')
          .toHaveChildren(1);
        expectNode(doc.rootElement?.children[0])
          .toHaveTag('span');
      },
      // Round-trip preserves operators but adds formatting
      roundtrip: '<div (>\n  <span>hello</span>',
      // Formatted output - STML always includes capture operators
      formatted: '<div (>\n  <span>hello</span>',
      // XML output never has capture syntax
      xml: '<div>\n  <span>hello</span>\n</div>'
    }
  },
  
  {
    name: 'multiple forward capture',
    input: '<div ((><span>one</span><em>two</em>',
    expected: {
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('div')
          .toHaveChildren(2);
      },
      // Formatter correctly shows both siblings captured
      roundtrip: '<div ((>\n  <span>one</span>\n  <em>two</em>',
      formatted: '<div ((>\n  <span>one</span>\n  <em>two</em>',
      xml: '<div><span>one</span><em>two</em></div>'
    }
  },
  
  {
    name: 'forward capture with text',
    input: '<div (>plain text content',
    expected: {
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('div')
          .toHaveChildren(1);
        expect(doc.rootElement?.children[0]?.type).toBe('Text');
      },
      roundtrip: '<div (>plain text content',
      formatted: '<div (>plain text content',
      xml: '<div>plain text content</div>'
    }
  },
  
  {
    name: 'nested forward captures',
    input: '<outer (><inner (>deep content',
    expected: {
      ast: (doc: any) => {
        const outer = doc.rootElement;
        expectNode(outer).toHaveTag('outer').toHaveChildren(1);
        const inner = outer?.children[0];
        expectNode(inner).toHaveTag('inner').toHaveChildren(1);
      },
      roundtrip: '<outer (>\n  <inner (>deep content',
      formatted: '<outer (>\n  <inner (>deep content',
      xml: '<outer>\n  <inner>deep content</inner>\n</outer>'
    }
  }
];

const backwardCaptureTests: StmlTestCase[] = [
  {
    name: 'basic backward capture',
    input: 'content before<) div>',
    expected: {
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('div')
          .toHaveChildren(1);
      },
      roundtrip: 'content before<) div>',
      formatted: 'content before<) div>',
      xml: '<div>content before</div>'
    }
  },
  
  {
    name: 'multiple backward capture',
    input: 'first<span>second</span><)) div>',
    expected: {
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('div')
          .toHaveChildren(2);
      },
      roundtrip: 'first\n<span>second</span>\n<)) div>',
      formatted: 'first\n<span>second</span>\n<)) div>',
      xml: '<div>first<span>second</span></div>'
    }
  }
];

const sandwichCaptureTests: StmlTestCase[] = [
  {
    name: 'basic sandwich capture',
    input: 'before<= div =>after',
    expected: {
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('div')
          .toHaveChildren(2);
      },
      roundtrip: 'before<= div =>after',
      formatted: 'before<= div =>after',
      xml: '<div>\n  before\n  after\n</div>'
    }
  },
  
  {
    name: 'sandwich with elements',
    input: '<span>before</span><= wrapper =><em>after</em>',
    expected: {
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('wrapper')
          .toHaveChildren(2);
      },
      roundtrip: '<span>before</span><= wrapper =><em>after</em>',
      formatted: '<span>before</span><= wrapper =><em>after</em>',
      xml: '<wrapper><span>before</span><em>after</em></wrapper>'
    }
  }
];

// Run all test suites
runStmlTestSuite('Forward Capture Operators', forwardCaptureTests);
runStmlTestSuite('Backward Capture Operators', backwardCaptureTests);
runStmlTestSuite('Sandwich Capture Operators', sandwichCaptureTests);

// Edge cases and error conditions can be tested separately
runStmlTestSuite('Capture Edge Cases', [
  {
    name: 'empty forward capture at end',
    input: '<div (>',
    expected: {
      ast: (doc: any) => {
        expectNode(doc.rootElement)
          .toHaveTag('div')
          .toHaveChildren(0);
      },
      roundtrip: '<div (>',
      formatted: '<div (>',
      xml: '<div />'
    }
  },
  
  {
    name: 'mixed capture types',
    input: '<) backward><forward (>text',
    expected: {
      // Complex validation
      ast: (doc: any) => {
        expect(doc.children.length).toBe(2);
      },
      roundtrip: '<) backward>\n<forward (>text',
      formatted: '<) backward>\n<forward (>text',
      xml: '<backward />\n<forward>text</forward>'
    }
  }
]);