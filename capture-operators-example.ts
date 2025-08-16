import { S } from './src';

console.log('=== STML Capture Operators Demo ===\n');

// ===========================================
// 1. Forward Capture: <tag (>
// ===========================================
console.log('1. FORWARD CAPTURE\n');

// Single capture
const example1 = `
<article>
  <h1 (>Building Web Components
  <p>Learn how to create reusable components.</p>
</article>`;

console.log('Input:');
console.log(example1);
console.log('\nResult:');
console.log(S(example1).format());

// Multiple captures
const example2 = `
<card ((>
<img src="photo.jpg"/>
<caption>Sunset at the beach</caption>
<date>2025-08-16</date>`;

console.log('\nMultiple forward capture:');
console.log('Input:', example2);
console.log('Result:');
console.log(S(example2).format());

// Nested forward captures
const example3 = `
<outer ((>
<inner (>This text gets captured by inner
<span>This span gets captured by outer</span>`;

console.log('\nNested forward captures:');
console.log('Input:', example3);
console.log('Result:');
console.log(S(example3).format());

// ===========================================
// 2. Backward Capture: <) tag >
// ===========================================
console.log('\n2. BACKWARD CAPTURE\n');

// Single backward capture
const example4 = `
<author>Jane Doe</author>
<) credit >`;

console.log('Input:', example4);
console.log('Result:', S(example4).format());

// Multiple backward captures
const example5 = `
<span>First</span>
<span>Second</span>
<span>Third</span>
<)) group >`;

console.log('\nMultiple backward capture:');
console.log('Input:', example5);
console.log('Result:');
console.log(S(example5).format());

// ===========================================
// 3. Sandwich Capture: <= tag =>
// ===========================================
console.log('\n3. SANDWICH CAPTURE\n');

// Basic sandwich
const example6 = `
<prev>Previous Page</prev>
<= nav =>
<next>Next Page</next>`;

console.log('Input:', example6);
console.log('Result:');
console.log(S(example6).format());

// Chained sandwiches
const example7 = `
<a>Alpha</a> <= wrapper => <b>Beta</b> <= container => <c>Gamma</c>`;

console.log('\nChained sandwiches:');
console.log('Input:', example7);
console.log('Result:');
console.log(S(example7).format());

// ===========================================
// 4. Practical Examples
// ===========================================
console.log('\n4. PRACTICAL EXAMPLES\n');

// Building a form field with label and input
const formField = `
<label (>Username:
<input type="text" name="username"/>
<small>Enter your username</small>`;

console.log('Form field with forward capture:');
console.log('Input:', formField);
console.log('Result:');
console.log(S(formField).format());

// Creating a definition list entry
const definition = `
<dt>STML</dt>
<) dd >`;

console.log('\nDefinition with backward capture:');
console.log('Input:', definition);
console.log('Result:');
console.log(S(definition).format());

// Building a navigation with sandwich
const navigation = `
<button>←</button>
<= nav-controls =>
<button>→</button>`;

console.log('\nNavigation with sandwich capture:');
console.log('Input:', navigation);
console.log('Result:');
console.log(S(navigation).format());

// ===========================================
// 5. Complex Composition
// ===========================================
console.log('\n5. COMPLEX COMPOSITION\n');

// Building a card component
const card = `
<card ((>
<header (>Product Details
<img src="product.jpg" alt="Product"/>
<content ((>
<h3>Amazing Product</h3>
<price>$99.99</price>
<description>This is an amazing product that does amazing things.</description>
<footer>
  <button>Add to Cart</button>
</footer>`;

console.log('Complex card structure:');
console.log('Input:', card);
const cardDoc = S(card);
console.log('Result:');
console.log(cardDoc.format());

// Analyze the structure
console.log('\nCard structure analysis:');
const cardEl = cardDoc.find('card').first();
console.log(`Card has ${cardEl?.children().length} direct children`);
console.log(`Header contains: "${cardEl?.find('header').text()}"`);
console.log(`Content has ${cardEl?.find('content').children().length} children`);

// ===========================================
// 6. With Comments (Transparent)
// ===========================================
console.log('\n6. COMMENTS ARE TRANSPARENT\n');

const withComments = `
<div ((>
<!-- This comment is ignored for capture -->
<span>First captured</span>
<!-- Another ignored comment -->
<span>Second captured</span>
<span>Not captured</span>`;

console.log('Comments don\'t affect capture count:');
console.log('Input:', withComments);
console.log('Result:');
console.log(S(withComments).format());

// ===========================================
// 7. Mixed Operators
// ===========================================
console.log('\n7. MIXED OPERATORS\n');

const mixed = `
<start>Begin</start>
<forward (>
  <) backward >
<= middle =>
<end>End</end>`;

console.log('Mixed operators:');
console.log('Input:', mixed);
console.log('Result:');
console.log(S(mixed).format());

// ===========================================
// 8. Building HTML-like structures
// ===========================================
console.log('\n8. HTML-LIKE STRUCTURES\n');

// Table row with captures
const tableRow = `
<tr (((>
<td>John Doe</td>
<td>john@example.com</td>
<td>Admin</td>
<td>Active</td>`;

console.log('Table row with all cells captured:');
console.log('Input:', tableRow);
console.log('Result:');
console.log(S(tableRow).format());

// List item with nested content
const listItem = `
<li (>
<strong (>Important: Remember to save your work
<button>Save</button>`;

console.log('\nList item with nested captures:');
console.log('Input:', listItem);
console.log('Result:');
console.log(S(listItem).format());

// ===========================================
// 9. Real-world use case: Component wrapper
// ===========================================
console.log('\n9. REAL-WORLD USE CASE\n');

const component = `
<!-- Icon and label captured together -->
<button ((>
<icon>📁</icon>
<label>Open File</label>
<shortcut>Ctrl+O</shortcut>

<!-- Status bar with sandwich capture -->
<span>Ready</span>
<= status-bar =>
<time>10:30 AM</time>

<!-- Error message with backward capture -->
<message>File not found</message>
<) error-wrapper >`;

console.log('UI Component examples:');
const componentDoc = S(component);
console.log(componentDoc.format());

// Query the results
console.log('\nComponent analysis:');
console.log(`Button contains ${componentDoc.find('button').children().length} elements`);
const statusBar = componentDoc.find('status-bar').first();
if (statusBar) {
  const childCount = statusBar.children().length;
  console.log(`Status bar contains ${childCount} children`);
}
console.log(`Error wrapper contains: "${componentDoc.find('error-wrapper message').text()}"`);

console.log('\n=== Capture Operators Demo Complete ===');