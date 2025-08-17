import { describe, test, expect } from 'bun:test';
import { S } from '../src';

// These tests document the AST structure after capture operator processing
// They use formatXml() to show the tree structure without capture syntax
// For testing STML round-tripping with capture syntax, see capture-roundtrip.test.ts

describe('Capture Operators - Edge Case Behavior Documentation', () => {
  describe('Current Implementation Behavior', () => {
    test('multiple sandwiches in sequence - second sandwich becomes empty', () => {
      // When two sandwich operators are in sequence, the first captures the second
      // The second sandwich doesn't get to execute its capture logic
      const stml = `<a>1</a> <= w1 => <= w2 => <b>2</b>`;
      const doc = S(stml);
      
      // Actual behavior: w1 captures a and w2, w2 is empty, b remains at document level
      const w1 = doc.find('w1').first();
      const w2 = w1?.find('w2').first();
      
      expect(w1?.find('a').length).toBe(1);
      expect(w1?.find('w2').length).toBe(1);
      expect(w2?.children().length).toBe(0); // w2 is empty
      expect(doc.find('b').length).toBe(1); // b stays at document level
      
      // Document the actual structure (as XML, not STML)
      expect(doc.formatXml()).toBe(
`<w1>
  <a>1</a>
  <w2 />
</w1>
<b>2</b>`
      );
    });

    test('sandwich between forward and backward - backward wins', () => {
      // When forward, sandwich, and backward are in sequence
      // The evaluation order causes backward to capture everything
      const stml = `<forward (> <= middle => <) backward >`;
      const doc = S(stml);
      
      // Actual behavior: backward captures forward (which contains middle)
      const backward = doc.find('backward').first();
      const forward = backward?.find('forward').first();
      const middle = forward?.find('middle').first();
      
      expect(backward).toBeDefined();
      expect(forward).toBeDefined();
      expect(middle).toBeDefined();
      expect(middle?.children().length).toBe(0);
      
      // Document the actual structure
      expect(doc.formatXml()).toBe(
`<backward>
  <forward>
    <middle />
  </forward>
</backward>`
      );
    });

    test('forward capturing multiple backward operators - captures as siblings', () => {
      // When forward captures multiple backward operators
      // The backward operators don't execute their capture logic
      const stml = `<forward ((> <) back1 > <) back2 >`;
      const doc = S(stml);
      
      const forward = doc.find('forward').first();
      
      // Both backward operators become direct children of forward
      expect(forward?.find('back1').length).toBe(1);
      expect(forward?.find('back2').length).toBe(1);
      
      // back2 does NOT contain back1
      const back2 = forward?.find('back2').first();
      expect(back2?.find('back1').length).toBe(0);
      
      // Document the actual structure
      expect(doc.formatXml()).toBe(
`<forward>
  <back1 />
  <back2 />
</forward>`
      );
    });

    test('complex mixed operators - forward and backward competing', () => {
      // When forward and backward operators compete for siblings
      const stml = `<a>1</a> <b>2</b> <forward ((> <c>3</c> <d>4</d> <)) backward >`;
      const doc = S(stml);
      
      // backward captures b and forward (which contains c and d)
      const backward = doc.find('backward').first();
      const forward = backward?.find('forward').first();
      
      expect(doc.find('a').length).toBe(1); // a stays at document level
      expect(backward?.find('b').length).toBe(1);
      expect(backward?.find('forward').length).toBe(1);
      expect(forward?.find('c').length).toBe(1);
      expect(forward?.find('d').length).toBe(1);
      
      // Document the actual structure
      expect(doc.formatXml()).toBe(
`<a>1</a>
<backward>
  <b>2</b>
  <forward>
    <c>3</c>
    <d>4</d>
  </forward>
</backward>`
      );
    });

    test('nested captures with text - complex nesting scenario', () => {
      // Complex nested capture with multiple operators
      const stml = `<a>1</a> <forward (((> <) b1 > <c>2</c> <) b2 > text`;
      const doc = S(stml);
      
      const forward = doc.find('forward').first();
      
      // Forward captures all three items as siblings
      expect(forward?.find('b1').length).toBe(1);
      expect(forward?.find('b2').length).toBe(1);
      expect(forward?.find('c').length).toBe(1);
      
      // The backward operators don't capture each other
      const b1 = forward?.find('b1').first();
      const b2 = forward?.find('b2').first();
      expect(b1?.children().length).toBe(0);
      expect(b2?.children().length).toBe(0);
      
      // Text remains at document level
      expect(doc.toString()).toContain('text');
      
      // Document the actual structure
      expect(doc.formatXml()).toBe(
`<a>1</a>
<forward>
  <b1 />
  <c>2</c>
  <b2 />
</forward>
text`
      );
    });
  });

  describe('Implementation Notes', () => {
    test('captured operators do not execute in temporary context', () => {
      // This test documents the key implementation decision:
      // When operators are captured by forward operators, they are processed
      // in a temporary context where sandwich and backward captures are skipped
      
      const stml = `<outer (> <= inner =>`;
      const doc = S(stml);
      
      // inner is captured by outer but doesn't execute its sandwich capture
      const outer = doc.find('outer').first();
      const inner = outer?.find('inner').first();
      
      expect(inner).toBeDefined();
      expect(inner?.children().length).toBe(0); // inner didn't capture anything
      
      expect(doc.formatXml()).toBe(
`<outer>
  <inner />
</outer>`
      );
    });

    test('only forward captures execute during nested processing', () => {
      // This documents that only forward captures work in nested contexts
      const stml = `<outer ((> <inner (> text <) backward >`;
      const doc = S(stml);
      
      const outer = doc.find('outer').first();
      const inner = outer?.find('inner').first();
      const backward = outer?.find('backward').first();
      
      // inner captures text (forward capture works)
      expect(inner?.text().trim()).toBe('text');
      
      // backward doesn't capture anything (backward capture skipped)
      expect(backward?.children().length).toBe(0);
      
      expect(doc.formatXml()).toBe(
`<outer>
  <inner> text </inner>
  <backward />
</outer>`
      );
    });
  });
});