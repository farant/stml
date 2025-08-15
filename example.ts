import { S } from './src';

const stmlString = `<?xml version="1.0" encoding="UTF-8"?>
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

console.log('=== STML Parser with Fluent API ===\n');

// Parse STML and create fluent wrapper
const doc = S(stmlString);

console.log(`Root element: ${doc.root().tagName()}\n`);

// Find and display all books
console.log('All books:');
doc.find('book').each((book, index) => {
  const $book = S(book);
  const title = $book.find('title').text();
  const author = $book.find('author').text();
  const year = $book.find('year').text();
  const price = $book.find('price');
  const currency = price.attr('currency');
  const amount = price.text();
  
  console.log(`\nBook ${index + 1}:`);
  console.log(`  ID: ${$book.attr('id')}`);
  console.log(`  Category: ${$book.attr('category')}`);
  console.log(`  Labels: ${$book.attr('labels')}`);
  console.log(`  Title: ${title}`);
  console.log(`  Author: ${author}`);
  console.log(`  Year: ${year}`);
  console.log(`  Price: ${currency} ${amount}`);
});

// Get special offers using CDATA content
console.log('\nSpecial Offers:');
const specialOffers = doc.find('special-offers').text().trim();
console.log(specialOffers);

console.log('\n=== Using CSS Selectors ===\n');

// Find book by ID
const book1 = doc.find('#book1');
console.log(`Book with ID 'book1': ${book1.find('title').text()}`);

// Find all fiction books using attribute selector
console.log('\nFiction books:');
doc.find('book[category="fiction"]').each((book) => {
  const $book = S(book);
  console.log(`  - ${$book.find('title').text()}`);
});

// Find books with 'classic' label
console.log('\nClassic books (using labels/class selector):');
doc.find('.classic').each((book) => {
  const $book = S(book);
  console.log(`  - ${$book.find('title').text()}`);
});

// Find bestsellers
console.log('\nBestsellers:');
doc.find('.bestseller').each((book) => {
  const $book = S(book);
  const title = $book.find('title').text();
  const price = $book.find('price');
  console.log(`  - ${title}: ${price.attr('currency')} ${price.text()}`);
});

// Complex selector: Find all USD prices
console.log('\nPrices in USD:');
const usdPrices = doc.find('price[currency="USD"]')
  .map((node) => S(node).text())
  .join(', ');
console.log(`  ${usdPrices}`);

// Descendant selector: All titles in bookstore
console.log('\nAll book titles:');
doc.find('bookstore title').each((title) => {
  console.log(`  - ${S(title).text()}`);
});

// Direct child selector
const directBookCount = doc.find('bookstore > book').length;
console.log(`\nDirect children books of bookstore: ${directBookCount}`);

console.log('\n=== Manipulation Demo ===\n');

// Add a rating to classic books
doc.find('.classic').each((book) => {
  S(book).append('<rating>5 stars</rating>');
});

console.log('Added ratings to classic books:');
doc.find('.classic').each((book) => {
  const $book = S(book);
  const title = $book.find('title').text();
  const rating = $book.find('rating').text();
  console.log(`  - ${title}: ${rating || 'No rating'}`);
});

// Add a new label to books before 1950
doc.find('book').each((book) => {
  const $book = S(book);
  const year = parseInt($book.find('year').text());
  if (year < 1950) {
    $book.addClass('vintage');
  }
});

console.log('\nVintage books (year < 1950):');
doc.find('.vintage').each((book) => {
  const $book = S(book);
  console.log(`  - ${$book.find('title').text()} (${$book.find('year').text()})`);
});

// Filter books by price
console.log('\nBooks under $12:');
doc.find('book')
  .filter((node) => {
    const price = parseFloat(S(node).find('price').text());
    return price < 12;
  })
  .each((book) => {
    const $book = S(book);
    const title = $book.find('title').text();
    const price = $book.find('price');
    console.log(`  - ${title}: ${price.attr('currency')} ${price.text()}`);
  });

// Get parent of a specific element
const gatsby = doc.find('title')
  .filter((node) => S(node).text() === 'The Great Gatsby')
  .first();

if (gatsby.hasNodes()) {
  const bookElement = gatsby.parent();
  console.log(`\n"The Great Gatsby" parent tag: ${bookElement.tagName()}`);
  console.log(`Parent ID: ${bookElement.attr('id')}`);
}

// Count elements
console.log('\n=== Statistics ===');
console.log(`Total books: ${doc.find('book').length}`);
console.log(`Fiction books: ${doc.find('book[category="fiction"]').length}`);
console.log(`Classic books: ${doc.find('.classic').length}`);
console.log(`Bestsellers: ${doc.find('.bestseller').length}`);
console.log(`Vintage books: ${doc.find('.vintage').length}`);

// Serialize back to STML (showing first 400 chars)
console.log('\n=== Serialized STML (first 400 chars) ===\n');
const serialized = doc.root().toString();
console.log(serialized.substring(0, 400) + '...\n(truncated for brevity)');