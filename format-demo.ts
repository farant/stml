import { S, formatStml, formatXml, StmlFormatter } from './src';

// Sample unformatted STML
const messyStml = `<?xml version="1.0"?><!DOCTYPE catalog><catalog><#header labels="top main"><title>Product Catalog</title><nav><link href="/home" active>Home</link><link href="/products">Products</link></nav></#><product id="1" featured recommended><name>Widget</name><price currency="USD">19.99</price><description!>A <fantastic> widget with special chars: & < > "</description><code!>if (price < 20) { buy(); }</code></product><#footer><copyright>© 2025</copyright></#></catalog>`;

console.log('=== STML Formatter Demo ===\n');

console.log('Original (unformatted):');
console.log(messyStml);
console.log('\n' + '='.repeat(60) + '\n');

// Parse the STML
const doc = S(messyStml);

// Format with default settings
console.log('Formatted STML (default settings):');
console.log(doc.format());
console.log('\n' + '='.repeat(60) + '\n');

// Format with custom indentation
console.log('Formatted STML (4 spaces):');
console.log(doc.format({ indent: 4 }));
console.log('\n' + '='.repeat(60) + '\n');

// Format with tabs
console.log('Formatted STML (tabs):');
console.log(doc.format({ indent: '\t' }));
console.log('\n' + '='.repeat(60) + '\n');

// Format with sorted attributes
console.log('Formatted STML (sorted attributes):');
console.log(doc.format({ sortAttributes: true }));
console.log('\n' + '='.repeat(60) + '\n');

// Format with attributes on separate lines
console.log('Formatted STML (split attributes):');
console.log(doc.format({ 
  indentAttributes: true,
  attributeIndent: 4 
}));
console.log('\n' + '='.repeat(60) + '\n');

// Convert to XML format
console.log('Formatted XML (converts STML features):');
console.log(doc.formatXml());
console.log('\n' + '='.repeat(60) + '\n');

// Pretty print (convenience method)
console.log('Pretty Print STML:');
console.log(doc.prettyPrint('stml'));
console.log('\n' + '='.repeat(60) + '\n');

// Custom formatter with all options
const customFormatter = new StmlFormatter({
  mode: 'stml',
  indent: 2,
  newline: '\n',
  maxLineLength: 60,
  preserveWhitespace: false,
  compactSelfClosing: true,
  sortAttributes: true,
  indentAttributes: false
});

console.log('Custom Formatter (compact self-closing, sorted attrs):');
console.log(customFormatter.format(doc.get(0)!));
console.log('\n' + '='.repeat(60) + '\n');

// Show fragment and raw content handling
const fragmentExample = `<article><#intro labels="section"><h1>Welcome</h1><p>This is the intro</p></#><content><code!>
function example() {
  const x = 10;
  if (x < 20) {
    console.log("Value: " + x);
  }
}
</code></content><#>Anonymous fragment<span>with content</span></#></article>`;

console.log('Fragment and Raw Content Example:');
console.log('\nOriginal:');
console.log(fragmentExample);

const fragDoc = S(fragmentExample);

console.log('\nFormatted STML:');
console.log(fragDoc.format());

console.log('\nFormatted XML:');
console.log(fragDoc.formatXml());

console.log('\n=== Demo Complete ===');