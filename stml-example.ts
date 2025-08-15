import { S } from './src';

// Example showcasing STML-specific features
const stmlString = `<?xml version="1.0" encoding="UTF-8"?>
<article featured published labels="tech tutorial">
  <header>
    <title>Understanding STML: Beyond XML</title>
    <author>STML Team</author>
    <metadata private encrypted>
      <created>2024-01-15</created>
      <updated>2024-01-20</updated>
    </metadata>
  </header>
  
  <content>
    <section labels="introduction important">
      <heading>What is STML?</heading>
      <paragraph>
        STML (Structured Text Markup Language) extends XML with modern features
        while maintaining full backward compatibility. It's designed for developers
        who want the structure of XML with the convenience of modern APIs.
      </paragraph>
    </section>
    
    <section labels="features">
      <heading>Key Features</heading>
      
      <feature enabled highlighted>
        <name>Boolean Attributes</name>
        <description>
          Attributes without values are automatically treated as boolean true,
          similar to HTML5. This makes markup cleaner and more intuitive.
        </description>
      </feature>
      
      <feature enabled>
        <name>Raw Content Tags</name>
        <code! language="javascript">
          // Use the ! suffix for raw content
          const Component = () => {
            return <div className="example">
              {items.map(item => <Item key={item.id} />)}
            </div>;
          };
        </code>
      </feature>
      
      <feature>
        <name>Smart Whitespace</name>
        <example!>
          STML automatically handles indentation in multiline text.
          
          Your content is normalized to the least indented line,
          preserving relative indentation while removing unnecessary
          leading spaces from markup formatting.
        </example>
      </feature>
    </section>
    
    <section labels="code-examples">
      <heading>Working with STML</heading>
      
      <snippet! type="typescript" runnable>
        import { S } from 'stml-parser';
        
        // Parse STML with fluent API
        const doc = S(stmlString);
        
        // Use CSS selectors with labels attribute
        doc.find('.important')
           .addClass('highlighted')
           .attr('processed', 'true');
        
        // Boolean attributes work naturally
        doc.find('[enabled]').each((node) => {
          console.log('Enabled feature:', S(node).find('name').text());
        });
      </snippet>
      
      <snippet! type="html">
        <!-- Raw content preserves everything -->
        <template>
          <div v-if="count > 0">
            {{ message }}
          </div>
        </template>
      </snippet>
    </section>
    
    <footer draft>
      <copyright>© 2024 STML Project</copyright>
      <links>
        <link href="https://github.com/stml/stml-parser" primary>GitHub</link>
        <link href="https://stml.dev/docs">Documentation</link>
      </links>
    </footer>
  </content>
</article>`;

console.log('=== STML Features Demo ===\n');

// Parse the document
const doc = S(stmlString);

// 1. Boolean Attributes
console.log('1. Boolean Attributes:');
console.log('   Article is featured:', doc.root().attr('featured') === 'true');
console.log('   Article is published:', doc.root().attr('published') === 'true');
console.log('   Metadata is private:', doc.find('metadata').attr('private') === 'true');
console.log('   Footer is draft:', doc.find('footer').attr('draft') === 'true');

// Find all elements with boolean attributes
const enabledFeatures = doc.find('[enabled]');
console.log(`   Found ${enabledFeatures.length} enabled features`);

console.log('\n2. Raw Content Tags (! suffix):');
// Find all raw content tags
doc.find('code').each((node) => {
  const code = S(node);
  console.log(`   Code snippet (${code.attr('language')}): preserves < and > characters`);
  const content = code.text();
  console.log(`   Contains JSX: ${content.includes('<div') && content.includes('</div>')}`);
});

doc.find('snippet').each((node) => {
  const snippet = S(node);
  console.log(`   Snippet type: ${snippet.attr('type')}`);
  if (snippet.attr('runnable')) {
    console.log('   This snippet is runnable');
  }
});

console.log('\n3. Smart Whitespace Trimming:');
const description = doc.find('description').first().text();
console.log('   Description (trimmed):');
console.log('   First line:', description.split('\n')[0]);

const example = doc.find('example').first().text();
console.log('   Example text is properly dedented:', !example.startsWith('          '));

console.log('\n4. CSS Selectors with Labels:');
// Using class-like selectors
console.log('   Important sections:', doc.find('.important').length);
console.log('   Tutorial labels:', doc.find('.tutorial').length);
console.log('   Tech articles:', doc.find('.tech').length);

// Complex selectors
const importantIntro = doc.find('section.introduction.important');
console.log('   Found intro section:', importantIntro.length > 0);

console.log('\n5. Fluent API Operations:');
// Add metadata
doc.find('metadata')
   .append('<lastAccessed>2024-01-21</lastAccessed>');

// Add classes to features
doc.find('feature[enabled]')
   .addClass('active')
   .addClass('ready');

// Check the modifications
const metadata = doc.find('metadata');
console.log('   Added lastAccessed:', metadata.find('lastAccessed').length > 0);

const activeFeatures = doc.find('.active');
console.log('   Features marked as active:', activeFeatures.length);

console.log('\n6. Combining Features:');
// Find enabled features with code examples
doc.find('feature[enabled]').each((feature) => {
  const $feature = S(feature);
  const name = $feature.find('name').text();
  const hasCode = $feature.find('code').length > 0;
  
  if (hasCode) {
    console.log(`   Feature "${name}" has code examples with raw content`);
  }
});

// Work with primary links that have boolean attributes
doc.find('link[primary]').each((link) => {
  const $link = S(link);
  console.log(`   Primary link: ${$link.text()} -> ${$link.attr('href')}`);
});

console.log('\n7. Serialization:');
// Show that features are preserved when serializing
const footerStr = doc.find('footer').toString();
console.log('   Footer preserves draft attribute:', footerStr.includes('draft'));

// Raw content tags keep their ! suffix
const codeElements = doc.find('code').toString();
console.log('   Code tags preserve ! suffix:', codeElements.includes('<code!'));

console.log('\n=== STML successfully extends XML with modern features! ===');