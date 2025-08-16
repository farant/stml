import { S } from './src';

console.log('=== STML Capture Operators Demo ===\n');

// 1. Forward Capture
console.log('1. Forward Capture: <tag (>');
console.log('   Captures next N siblings as children\n');

const forward1 = `<div (><span>hello</span>`;
console.log('Input: ', forward1);
console.log('Output:', S(forward1).format());
console.log();

const forward2 = `<div ((><a>first</a><b>second</b><c>third</c>`;
console.log('Input: ', `<div ((><a>first</a><b>second</b><c>third</c>`);
console.log('Output:', S(forward2).format());
console.log();

// 2. Backward Capture
console.log('2. Backward Capture: <) tag >');
console.log('   Captures previous N siblings as children\n');

const backward1 = `<a>before</a> <) wrapper >`;
console.log('Input: ', backward1);
console.log('Output:', S(backward1).format());
console.log();

const backward2 = `<a>1</a><b>2</b> <)) wrapper >`;
console.log('Input: ', backward2);
console.log('Output:', S(backward2).format());
console.log();

// 3. Sandwich Capture
console.log('3. Sandwich Capture: <= tag =>');
console.log('   Captures previous and next siblings\n');

const sandwich1 = `<a>before</a> <= wrapper => <b>after</b>`;
console.log('Input: ', sandwich1);
console.log('Output:', S(sandwich1).format());
console.log();

// 4. Complex Example
console.log('4. Complex Example:\n');

const complex = `
<document>
  <header>Title</header>
  <div ((>
  <p>First paragraph</p>
  <p>Second paragraph</p>
  <p>Third paragraph</p>
  <footer>End</footer>
</document>`;

console.log('Input:', complex);
console.log('Output:', S(complex).format());
console.log();

// 5. Mixed operators
console.log('5. Mixed Operators:\n');

const mixed = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;
console.log('Input:', mixed);
console.log('Output:', S(mixed).format());

console.log('\n=== Demo Complete ===');