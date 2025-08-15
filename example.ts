import { S } from './src';
import { NodeType } from './src/types';
import type { ElementNode, ProcessingInstructionNode } from './src/types';

// Showcase STML-specific features
const stmlString = `<?xml version="1.0" encoding="UTF-8"?>
<?custom-processor instruction-data?>
<!DOCTYPE bookstore SYSTEM "bookstore.dtd">
<bookstore>
  <!-- Fragment for header content -->
  <#header-section labels="top-content">
    <banner featured>Welcome to our STML Bookstore!</banner>
    <nav>
      <link href="/fiction" active>Fiction</link>
      <link href="/non-fiction">Non-Fiction</link>
      <link href="/classics" selected>Classics</link>
    </nav>
  </#>
  
  <book category="fiction" id="book1" labels="classic bestseller">
    <title>The Great Gatsby</title>
    <author>F. Scott Fitzgerald</author>
    <year>1925</year>
    <price currency="USD">10.99</price>
    <description!>
      A masterpiece of American literature featuring Jay Gatsby's pursuit 
      of the American Dream. Contains themes of wealth, love & tragedy.
      
      Special characters preserved: < > & " '
      No need for CDATA sections!
    </description>
  </book>
  
  <book category="non-fiction" id="book2" labels="science bestseller">
    <title>A Brief History of Time</title>
    <author>Stephen Hawking</author>
    <year>1988</year>
    <price currency="USD">15.99</price>
    <code-sample!>
      // Example physics calculation
      E = mc²
      if (speed < lightSpeed) {
        time = distance / speed;
      }
    </code-sample>
  </book>
  
  <book category="fiction" id="book3" labels="dystopian classic" featured recommended>
    <title>1984</title>
    <author>George Orwell</author>
    <year>1949</year>
    <price currency="GBP">12.99</price>
    <#metadata>
      <isbn>978-0452284234</isbn>
      <publisher>Signet Classic</publisher>
      <#ratings-summary labels="verified">
        <average>4.5</average>
        <count>1000000</count>
      </#>
    </#>
  </book>
  
  <!-- Anonymous fragment for special content -->
  <#>
    <special-offers!>
      Get 20% off on all fiction books!
      Use code: FICTION20
      
      Valid through: 12/31/2025
      Terms & conditions apply
    </special-offers>
    <newsletter-signup disabled/>
  </#>
</bookstore>`;

console.log('=== STML Parser - Advanced Features Demo ===\n');

// Parse STML and create fluent wrapper
const doc = S(stmlString);

console.log(`Root element: ${doc.root().tagName()}\n`);

// Demonstrate fragment support
console.log('=== Fragment Tags ===\n');

// Find named fragments
const headerSection = doc.find('#header-section');
console.log(`Found header fragment: ${headerSection.hasNodes()}`);
console.log(`Header fragment labels: ${headerSection.attr('labels')}`);

// Find content within fragments
const banner = doc.find('#header-section banner');
console.log(`Banner text: ${banner.text()}`);
console.log(`Banner has 'featured' attribute: ${banner.hasAttr('featured')}`);

// Find all fragments (named and anonymous)
console.log('\nAll fragments in document:');
doc.find(':is(fragment)').each((fragment) => {
  const $frag = S(fragment);
  const elem = $frag.get(0) as ElementNode | undefined;
  const id = elem?.fragmentId;
  console.log(`  - Fragment${id ? ` (ID: ${id})` : ' (anonymous)'}`);
});

// Find non-fragment elements
console.log('\nNon-fragment top-level elements:');
doc.find('bookstore > :not(fragment)').each((elem) => {
  const $elem = S(elem);
  console.log(`  - <${$elem.tagName()}>`);
});

console.log('\n=== Boolean Attributes ===\n');

// Find elements with boolean attributes
const activeLink = doc.find('link[active]');
console.log(`Active link: ${activeLink.text()}`);
console.log(`Active attribute value: ${activeLink.attr('active')}`); // Should be 'true'

const selectedLink = doc.find('link[selected]');
console.log(`Selected link: ${selectedLink.text()}`);

const featuredBook = doc.find('book[featured]');
console.log(`\nFeatured book: ${featuredBook.find('title').text()}`);
console.log(`Also recommended: ${featuredBook.hasAttr('recommended')}`);

console.log('\n=== Raw Content Tags (! suffix) ===\n');

// Get raw content from description
const description = doc.find('description').text();
console.log('Book description (raw content preserved):');
console.log(description);

// Get code sample with special characters
console.log('\nCode sample from physics book:');
const codeSample = doc.find('code-sample').text();
console.log(codeSample);

// Special offers with preserved formatting
console.log('\nSpecial offers (raw content):');
const specialOffers = doc.find('special-offers').text();
console.log(specialOffers);

console.log('\n=== Smart Whitespace Trimming ===\n');

// The raw content tags automatically dedent multi-line content
console.log('Notice how the indentation is normalized in the raw content above.');

console.log('\n=== CSS Selectors with Labels ===\n');

// Using class-like selectors with labels attribute
console.log('Classic books:');
doc.find('.classic').each((book) => {
  const $book = S(book);
  console.log(`  - ${$book.find('title').text()} (${$book.find('year').text()})`);
});

console.log('\nBestsellers with price:');
doc.find('.bestseller').each((book) => {
  const $book = S(book);
  const title = $book.find('title').text();
  const price = $book.find('price');
  console.log(`  - ${title}: ${price.attr('currency')} ${price.text()}`);
});

// Multiple labels
console.log('\nBooks with multiple labels:');
doc.find('book').each((book) => {
  const $book = S(book);
  const labels = $book.attr('labels');
  if (labels && labels.split(' ').length > 1) {
    console.log(`  - ${$book.find('title').text()}: [${labels}]`);
  }
});

console.log('\n=== Processing Instructions & DOCTYPE ===\n');

// Access processing instructions
const docNode = doc.get(0);
if (docNode && docNode.type === NodeType.Document) {
  const piNodes = docNode.children.filter((node): node is ProcessingInstructionNode => 
    node.type === NodeType.ProcessingInstruction
  );
  piNodes.forEach((pi: ProcessingInstructionNode) => {
    console.log(`Processing Instruction: <?${pi.target} ${pi.data}?>`);
  });
}

// Check DOCTYPE
if (docNode && docNode.type === NodeType.Document && docNode.docType) {
  console.log(`DOCTYPE: <!DOCTYPE ${docNode.docType.declaration}>`);
}

console.log('\n=== Nested Fragments ===\n');

// Find nested fragments
const metadataFragment = doc.find('#metadata');
console.log(`Book with metadata: ${metadataFragment.parent().find('title').text()}`);

const ratingsFragment = doc.find('#ratings-summary');
console.log(`Ratings fragment labels: ${ratingsFragment.attr('labels')}`);
console.log(`Average rating: ${ratingsFragment.find('average').text()}`);
console.log(`Rating count: ${ratingsFragment.find('count').text()}`);

console.log('\n=== Serialization Modes ===\n');

// Get both STML and XML representations
const book1Element = doc.find('#book1').get(0);
if (book1Element) {
  console.log('STML format (preserves STML features):');
  console.log(doc.find('#book1').outerHTML().substring(0, 200) + '...');
  
  console.log('\nXML format (converts to XML-compatible):');
  console.log(doc.find('#book1').outerXml().substring(0, 200) + '...');
}

console.log('\n=== Manipulation with STML Features ===\n');

// Add a new fragment with recommendations
doc.find('bookstore').append(`
  <#recommendations labels="ai-generated">
    <suggestion priority>Check out our new arrivals!</suggestion>
    <suggestion>Browse by genre</suggestion>
  </#>
`);

console.log('Added recommendations fragment');
const recommendations = doc.find('#recommendations');
console.log(`Recommendations count: ${recommendations.find('suggestion').length}`);
console.log(`Priority suggestion: ${recommendations.find('suggestion[priority]').text()}`);

// Add boolean attributes dynamically
doc.find('book').first().attr('promotional', 'true');
doc.find('book').last().attr('clearance', 'true');

console.log('\nBooks with special status:');
console.log(`Promotional: ${doc.find('book[promotional]').find('title').text()}`);
console.log(`Clearance: ${doc.find('book[clearance]').find('title').text()}`);

console.log('\n=== Statistics ===');
console.log(`Total books: ${doc.find('book').length}`);
console.log(`Books with raw descriptions: ${doc.find('book description').length}`);
console.log(`Total fragments: ${doc.find(':is(fragment)').length}`);
console.log(`Named fragments: ${doc.find(':is(fragment)').filter((n) => {
  const elem = S(n).get(0) as ElementNode | undefined;
  return !!elem?.fragmentId;
}).length}`);
console.log(`Elements with boolean attributes: ${doc.find('[featured], [active], [selected], [disabled], [recommended]').length}`);

// Show innerHTML vs innerXml
console.log('\n=== innerHTML vs innerXml ===\n');
const firstBook = doc.find('book').first();
console.log('Book innerHTML (STML format, first 150 chars):');
console.log(firstBook.innerHTML().substring(0, 150) + '...');

console.log('\nBook innerXml (XML format, first 150 chars):');
console.log(firstBook.innerXml().substring(0, 150) + '...');

console.log('\n=== Complete Example Done ===');