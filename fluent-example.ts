import { S } from './src';

// Example of fluent STML API similar to jQuery

const stmlString = `
<library>
  <section id="fiction" labels="genre-section featured">
    <book isbn="123" labels="classic">
      <title>The Great Gatsby</title>
      <author>F. Scott Fitzgerald</author>
      <year>1925</year>
    </book>
    <book isbn="456" labels="classic dystopian">
      <title>1984</title>
      <author>George Orwell</author>
      <year>1949</year>
    </book>
  </section>
  <section id="non-fiction" labels="genre-section">
    <book isbn="789" labels="science">
      <title>A Brief History of Time</title>
      <author>Stephen Hawking</author>
      <year>1988</year>
    </book>
  </section>
</library>
`;

console.log('=== Fluent STML API Demo ===\n');

// Parse STML and create a fluent wrapper
const doc = S(stmlString);

// Find all books
console.log('All books:');
doc.find('book').each((book, i) => {
  const $book = S(book);
  const title = $book.find('title').text();
  const author = $book.find('author').text();
  console.log(`  ${i + 1}. "${title}" by ${author}`);
});

console.log('\nClassic books (using labels):');
doc.find('.classic').each((book) => {
  const $book = S(book);
  console.log(`  - ${$book.find('title').text()}`);
});

// Method chaining
console.log('\nBooks from 1940s:');
doc.find('book')
  .filter((node) => {
    const year = parseInt(S(node).find('year').text());
    return year >= 1940 && year < 1950;
  })
  .each((book) => {
    const $book = S(book);
    console.log(`  - ${$book.find('title').text()} (${$book.find('year').text()})`);
  });

// Traversal
console.log('\nSection of "1984":');
const orwellBook = doc.find('title').filter((node) => S(node).text() === '1984').parent();
const section = orwellBook.closest('section');
console.log(`  Section ID: ${section.attr('id')}`);
console.log(`  Section labels: ${section.attr('labels')}`);

// Manipulation
console.log('\n=== Manipulation Demo ===\n');

// Add a new book
const newBook = S(`
  <book isbn="999" labels="modern bestseller">
    <title>The Da Vinci Code</title>
    <author>Dan Brown</author>
    <year>2003</year>
  </book>
`);

// Append to fiction section
doc.find('#fiction').append(newBook);

// Add a class to all books from before 1950
doc.find('book').each((book) => {
  const $book = S(book);
  const year = parseInt($book.find('year').text());
  if (year < 1950) {
    $book.addClass('vintage');
  }
});

// Check our changes
console.log('Books in fiction section after adding new book:');
doc.find('#fiction book').each((book) => {
  const $book = S(book);
  const labels = $book.attr('labels') || '';
  console.log(`  - ${$book.find('title').text()} [${labels}]`);
});

// Create a collection of all vintage books
console.log('\nVintage books (added label):');
doc.find('.vintage').each((book) => {
  const $book = S(book);
  console.log(`  - ${$book.find('title').text()} (${$book.find('year').text()})`);
});

// Get text content of all authors
console.log('\nAll authors:');
const authors = doc.find('author').map((node) => S(node).text());
console.log(`  ${authors.join(', ')}`);

// Check if any book has a specific ISBN
console.log('\nHas book with ISBN 999?', doc.find('[isbn="999"]').hasNodes());

// Remove a book
console.log('\nRemoving "The Da Vinci Code"...');
doc.find('title')
  .filter((node) => S(node).text() === 'The Da Vinci Code')
  .parent()
  .remove();

console.log('Books remaining in fiction:');
doc.find('#fiction book').each((book) => {
  console.log(`  - ${S(book).find('title').text()}`);
});

// Clone a book
console.log('\nCloning "1984" to non-fiction...');
const clonedBook = doc.find('title')
  .filter((node) => S(node).text() === '1984')
  .parent()
  .clone();

doc.find('#non-fiction').append(clonedBook);

console.log('Books in non-fiction after cloning:');
doc.find('#non-fiction book').each((book) => {
  console.log(`  - ${S(book).find('title').text()}`);
});

// Serialize back to STML
console.log('\n=== Final STML (First 500 chars) ===\n');
const output = doc.root().toString();
console.log(output.substring(0, 500) + '...');