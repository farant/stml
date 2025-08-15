import { parseXml, getElementsByTagName, getTextContent, toXmlString, querySelector, querySelectorAll } from './src';

const xmlString = `<?xml version="1.0" encoding="UTF-8"?>
<bookstore>
  <book category="fiction" id="book1" labels="classic bestseller">
    <title>The Great Gatsby</title>
    <author>F. Scott Fitzgerald</author>
    <year>1925</year>
    <price currency="USD">10.99</price>
  </book>
  <book category="non-fiction" id="book2" labels="science bestseller">
    <title>A Brief History of Time</title>
    <author>Stephen Hawking</author>
    <year>1988</year>
    <price currency="USD">15.99</price>
  </book>
  <book category="fiction" id="book3" labels="dystopian classic">
    <title>1984</title>
    <author>George Orwell</author>
    <year>1949</year>
    <price currency="GBP">12.99</price>
  </book>
  <!-- More books can be added here -->
  <special-offers>
    <![CDATA[
      Get 20% off on all fiction books!
      Use code: FICTION20
    ]]>
  </special-offers>
</bookstore>`;

console.log('Parsing XML...\n');
const document = parseXml(xmlString);

console.log('Document parsed successfully!');
console.log(`Root element: ${document.rootElement?.tagName}\n`);

console.log('=== Using Traditional Methods ===\n');
const books = getElementsByTagName(document, 'book');
console.log(`Found ${books.length} books:\n`);

books.forEach((book, index) => {
  const title = getElementsByTagName(book, 'title')[0];
  const author = getElementsByTagName(book, 'author')[0];
  const year = getElementsByTagName(book, 'year')[0];
  const price = getElementsByTagName(book, 'price')[0];
  
  console.log(`Book ${index + 1}:`);
  console.log(`  ID: ${book.attributes.get('id')}`);
  console.log(`  Category: ${book.attributes.get('category')}`);
  console.log(`  Title: ${title ? getTextContent(title).trim() : 'N/A'}`);
  console.log(`  Author: ${author ? getTextContent(author).trim() : 'N/A'}`);
  console.log(`  Year: ${year ? getTextContent(year).trim() : 'N/A'}`);
  console.log(`  Price: ${price ? `${price.attributes.get('currency')} ${getTextContent(price).trim()}` : 'N/A'}`);
  console.log();
});

const specialOffers = getElementsByTagName(document, 'special-offers')[0];
if (specialOffers && specialOffers.children[0]) {
  console.log('Special Offers:');
  console.log(specialOffers.children[0].type === 'CData' 
    ? (specialOffers.children[0] as any).content.trim()
    : getTextContent(specialOffers).trim());
  console.log();
}

console.log('\n=== Using CSS Selectors ===\n');

// Find books by ID
const book1 = querySelector(document, '#book1');
console.log(`Book with ID 'book1': ${book1 ? getTextContent(querySelector(book1, 'title')!).trim() : 'Not found'}`);

// Find all fiction books
const fictionBooks = querySelectorAll(document, 'book[category="fiction"]');
console.log(`\nFiction books (${fictionBooks.length}):`);
fictionBooks.forEach(book => {
  const title = querySelector(book, 'title');
  console.log(`  - ${title ? getTextContent(title).trim() : 'Unknown'}`);
});

// Find books with 'classic' label
const classics = querySelectorAll(document, '.classic');
console.log(`\nClassic books (using labels attribute):`);
classics.forEach(book => {
  const title = querySelector(book, 'title');
  console.log(`  - ${title ? getTextContent(title).trim() : 'Unknown'}`);
});

// Find bestsellers
const bestsellers = querySelectorAll(document, '.bestseller');
console.log(`\nBestsellers (${bestsellers.length}):`);
bestsellers.forEach(book => {
  const title = querySelector(book, 'title');
  const price = querySelector(book, 'price');
  console.log(`  - ${title ? getTextContent(title).trim() : 'Unknown'}: ${price?.attributes.get('currency')} ${price ? getTextContent(price).trim() : 'N/A'}`);
});

// Complex selector: Find all prices in USD
const usdPrices = querySelectorAll(document, 'price[currency="USD"]');
console.log(`\nPrices in USD: ${usdPrices.map(p => getTextContent(p).trim()).join(', ')}`);

// Descendant selector: All titles inside bookstore
const allTitles = querySelectorAll(document, 'bookstore title');
console.log(`\nAll book titles:`);
allTitles.forEach(title => {
  console.log(`  - ${getTextContent(title).trim()}`);
});

// Direct child selector
const directBooks = querySelectorAll(document, 'bookstore > book');
console.log(`\nDirect children books of bookstore: ${directBooks.length}`);

console.log('\n=== Serializing back to XML ===\n');
if (document.rootElement) {
  const serialized = toXmlString(document.rootElement);
  console.log(serialized.substring(0, 200) + '...\n(truncated for brevity)');
} else {
  console.log('No root element found');
}