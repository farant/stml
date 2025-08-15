import { parseXml, getElementsByTagName, getTextContent, toXmlString } from './src';

const xmlString = `<?xml version="1.0" encoding="UTF-8"?>
<bookstore>
  <book category="fiction" id="book1">
    <title>The Great Gatsby</title>
    <author>F. Scott Fitzgerald</author>
    <year>1925</year>
    <price currency="USD">10.99</price>
  </book>
  <book category="non-fiction" id="book2">
    <title>A Brief History of Time</title>
    <author>Stephen Hawking</author>
    <year>1988</year>
    <price currency="USD">15.99</price>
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

console.log('\nSerializing back to XML:');
console.log('========================\n');
if (document.rootElement) {
  const serialized = toXmlString(document.rootElement);
  console.log(serialized);
} else {
  console.log('No root element found');
}