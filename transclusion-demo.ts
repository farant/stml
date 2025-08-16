import { S } from './src';

// Example STML with transclusion
const stmlDoc = `
<document>
  <!-- Define reusable content fragments -->
  <#header labels="top-section">
    <h1>Welcome to STML Transclusion</h1>
    <nav>
      <a href="#intro">Introduction</a>
      <a href="#features">Features</a>
      <a href="#examples">Examples</a>
    </nav>
  </#>
  
  <#footer>
    <hr/>
    <p>© 2025 STML Parser - Advanced Transclusion System</p>
    <p>Contact: info@example.com</p>
  </#>
  
  <!-- Define styled components -->
  <aside labels="sidebar important" hidden>
    <h3>Important Notes</h3>
    <ul>
      <li>Transclusion allows content reuse</li>
      <li>Fragments include children only</li>
      <li>Other selectors include full elements</li>
    </ul>
  </aside>
  
  <section labels="warning-box" style="color: red;">
    <strong>Warning:</strong> This is a demo of transclusion
  </section>
  
  <!-- Main content using transclusion -->
  <main>
    <!-- Include fragment children -->
    <<#header>>
    
    <article id="intro">
      <h2>Introduction</h2>
      <p>This document demonstrates STML transclusion features.</p>
      
      <!-- Include elements by class/label -->
      <<.important>>
    </article>
    
    <article id="features">
      <h2>Features</h2>
      <p>STML supports various transclusion patterns:</p>
      
      <!-- Complex selector -->
      <<aside[hidden]>>
      
      <!-- Include warning -->
      <<.warning-box>>
    </article>
    
    <article id="examples">
      <h2>Code Examples</h2>
      <code! labels="example-code">
        // Transclusion syntax
        [[#fragment-id]]    // Include fragment children
        [[.class-name]]     // Include elements by class
        [[tag[attr]]]       // Include by selector
      </code>
      
      <p>Here's the code example:</p>
      <<.example-code>>
    </article>
    
    <!-- Include footer -->
    <<#footer>>
  </main>
  
  <!-- Nested transclusion example -->
  <#part1>Part 1 content</#>
  <#part2>Start → <<#part1>> ← End</#>
  <#combined>
    Combined: <<#part2>>
  </#>
  
  <section id="nested-demo">
    <h2>Nested Transclusion</h2>
    <<#combined>>
  </section>
</document>
`;

console.log('=== STML Transclusion Demo ===\n');

// Parse the document
const doc = S(stmlDoc);

console.log('Original document structure:');
console.log('- Fragments found:', doc.find(':is(fragment)').length);
console.log('- Transclusions found:', doc.hasTransclusions() ? 'Yes' : 'No');
console.log();

// Show the original with transclusions
console.log('=== Original (with transclusion tags) ===\n');
const main = doc.find('main');
console.log(main.format());
console.log();

// Expand transclusions
console.log('=== Expanded (transclusions resolved) ===\n');
const expanded = doc.expandTransclusions();
const expandedMain = expanded.find('main');
console.log(expandedMain.format());
console.log();

// Show specific examples
console.log('=== Transclusion Examples ===\n');

console.log('1. Fragment transclusion (<<#header>>) includes only children:');
const headerFragment = doc.find('#header');
console.log('   Original fragment:', headerFragment.outerHTML().substring(0, 50) + '...');
console.log('   Transcluded result: Just the <h1> and <nav> contents\n');

console.log('2. Class selector (<<.important>>) includes full element:');
const important = doc.find('.important');
console.log('   Original element:', important.outerHTML().substring(0, 60) + '...');
console.log('   Transcluded result: Complete <aside> with attributes\n');

console.log('3. Complex selector (<<aside[hidden]>>) works too:');
console.log('   Matches elements with specific attributes\n');

console.log('4. Nested transclusion:');
const nestedSection = expanded.find('#nested-demo');
console.log('   Result:', nestedSection.text().trim());
console.log();

// Show circular reference handling
console.log('=== Circular Reference Protection ===\n');

const circularDoc = S(`
  <root>
    <#a>A: <<#b>></#>
    <#b>B: <<#a>></#>
    <output><<#a>></output>
  </root>
`);

console.log('Document with circular reference:');
console.log(circularDoc.format());
console.log();

console.log('Expanded (with protection):');
const expandedCircular = circularDoc.expandTransclusions();
console.log(expandedCircular.find('output').html());
console.log();

// Performance with depth limit
console.log('=== Depth Limit Example ===\n');

const deepDoc = S(`
  <root>
    <#level1>L1 <<#level2>></#>
    <#level2>L2 <<#level3>></#>
    <#level3>L3 <<#level4>></#>
    <#level4>L4 <<#level5>></#>
    <#level5>L5 END</#>
    <output><<#level1>></output>
  </root>
`);

console.log('With default depth (10):');
const expandedDeep = deepDoc.expandTransclusions();
console.log(expandedDeep.find('output').text());

console.log('\nWith depth limit 3:');
const expandedLimited = deepDoc.expandTransclusions({ maxDepth: 3 });
console.log(expandedLimited.find('output').text());
console.log();

// Raw content preservation
console.log('=== Raw Content with Transclusion ===\n');

const rawDoc = S(`
  <root>
    <script! labels="code-sample">
      // This is not parsed
      function example() {
        // Even <<#test>> is preserved
        return "<<.label>>";
      }
    </script>
    <output>
      Include the script:
      <<.code-sample>>
    </output>
  </root>
`);

console.log('Raw content transclusion preserves special characters:');
const expandedRaw = rawDoc.expandTransclusions();
console.log(expandedRaw.find('output').format());

console.log('\n=== Demo Complete ===');