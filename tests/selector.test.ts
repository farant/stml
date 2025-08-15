import { describe, test, expect } from 'bun:test';
import { StmlParser } from '../src/parser';
import { querySelector, querySelectorAll, matches, closest } from '../src/query';
import type { ElementNode } from '../src/types';

describe('CSS Selectors', () => {
  const xml = `
    <library>
      <section id="fiction" class="genre-section featured">
        <book isbn="123" category="novel">
          <title>The Great Gatsby</title>
          <author>F. Scott Fitzgerald</author>
          <year>1925</year>
        </book>
        <book isbn="456" category="novel classic">
          <title>1984</title>
          <author>George Orwell</author>
          <year>1949</year>
        </book>
      </section>
      <section id="non-fiction" class="genre-section">
        <book isbn="789" category="science">
          <title>A Brief History of Time</title>
          <author>Stephen Hawking</author>
          <year>1988</year>
        </book>
      </section>
    </library>
  `;
  
  const parser = new StmlParser(xml);
  const doc = parser.parse();

  describe('Tag selectors', () => {
    test('should find elements by tag name', () => {
      const books = querySelectorAll(doc, 'book');
      expect(books.length).toBe(3);
      
      const titles = querySelectorAll(doc, 'title');
      expect(titles.length).toBe(3);
    });

    test('querySelector should return first match', () => {
      const firstBook = querySelector(doc, 'book');
      expect(firstBook).toBeDefined();
      expect(firstBook?.attributes.get('isbn')).toBe('123');
    });
  });

  describe('ID selectors', () => {
    test('should find element by ID', () => {
      const fiction = querySelector(doc, '#fiction');
      expect(fiction).toBeDefined();
      expect(fiction?.tagName).toBe('section');
      expect(fiction?.attributes.get('id')).toBe('fiction');
    });

    test('should return null for non-existent ID', () => {
      const notFound = querySelector(doc, '#doesnotexist');
      expect(notFound).toBeNull();
    });
  });

  describe('Class selectors', () => {
    test('should find elements by class', () => {
      const sections = querySelectorAll(doc, '.genre-section');
      expect(sections.length).toBe(2);
    });

    test('should match multiple classes', () => {
      const featured = querySelector(doc, '.featured');
      expect(featured).toBeDefined();
      expect(featured?.attributes.get('id')).toBe('fiction');
    });

    test('should support labels attribute as classes', () => {
      const xmlWithLabels = `
        <root>
          <item labels="important urgent"/>
          <item labels="important"/>
          <item labels="urgent pending"/>
        </root>
      `;
      const labelsDoc = new StmlParser(xmlWithLabels).parse();
      
      const important = querySelectorAll(labelsDoc, '.important');
      expect(important.length).toBe(2);
      
      const urgent = querySelectorAll(labelsDoc, '.urgent');
      expect(urgent.length).toBe(2);
      
      const pending = querySelectorAll(labelsDoc, '.pending');
      expect(pending.length).toBe(1);
    });

    test('should work with both class and labels attributes', () => {
      const xmlMixed = `
        <root>
          <item class="old-style" labels="new-style"/>
          <item labels="only-labels"/>
          <item class="only-class"/>
        </root>
      `;
      const mixedDoc = new StmlParser(xmlMixed).parse();
      
      const oldStyle = querySelector(mixedDoc, '.old-style');
      expect(oldStyle).toBeDefined();
      
      const newStyle = querySelector(mixedDoc, '.new-style');
      expect(newStyle).toBeDefined();
      expect(newStyle).toBe(oldStyle); // Same element
      
      const onlyLabels = querySelector(mixedDoc, '.only-labels');
      expect(onlyLabels).toBeDefined();
      
      const onlyClass = querySelector(mixedDoc, '.only-class');
      expect(onlyClass).toBeDefined();
    });
  });

  describe('Attribute selectors', () => {
    test('should find elements with attribute', () => {
      const withIsbn = querySelectorAll(doc, '[isbn]');
      expect(withIsbn.length).toBe(3);
    });

    test('should match attribute value exactly', () => {
      const book = querySelector(doc, '[isbn="456"]');
      expect(book).toBeDefined();
      const title = querySelector(book!, 'title');
      expect(title?.children[0]).toBeDefined();
      expect((title?.children[0] as any).content?.trim()).toBe('1984');
    });

    test('should match attribute value containing word', () => {
      const classics = querySelectorAll(doc, '[category~="classic"]');
      expect(classics.length).toBe(1);
    });

    test('should match attribute value starting with', () => {
      const novels = querySelectorAll(doc, '[category^="novel"]');
      expect(novels.length).toBe(2);
    });

    test('should match attribute value ending with', () => {
      const science = querySelectorAll(doc, '[category$="science"]');
      expect(science.length).toBe(1);
    });

    test('should match attribute value containing substring', () => {
      const containing = querySelectorAll(doc, '[category*="ove"]');
      expect(containing.length).toBe(2);
    });
  });

  describe('Descendant combinators', () => {
    test('should find descendants with space combinator', () => {
      const sectionTitles = querySelectorAll(doc, 'section title');
      expect(sectionTitles.length).toBe(3);
    });

    test('should find direct children with > combinator', () => {
      const directBooks = querySelectorAll(doc, 'section > book');
      expect(directBooks.length).toBe(3);
      
      // title is not direct child of section
      const directTitles = querySelectorAll(doc, 'section > title');
      expect(directTitles.length).toBe(0);
    });
  });

  describe('Complex selectors', () => {
    test('should combine multiple selector types', () => {
      const fictionBooks = querySelectorAll(doc, '#fiction book');
      expect(fictionBooks.length).toBe(2);
    });

    test('should match tag with class', () => {
      const sections = querySelectorAll(doc, 'section.genre-section');
      expect(sections.length).toBe(2);
    });

    test('should match tag with attribute', () => {
      const novels = querySelectorAll(doc, 'book[category~="novel"]');
      expect(novels.length).toBe(2);
    });

    test('should chain combinators', () => {
      const titles = querySelectorAll(doc, 'library section book title');
      expect(titles.length).toBe(3);
    });
  });

  describe('Pseudo-classes', () => {
    test('should match :first-child', () => {
      const firstBooks = querySelectorAll(doc, 'book:first-child');
      expect(firstBooks.length).toBe(2); // First book in each section
    });

    test('should match :last-child', () => {
      const lastBooks = querySelectorAll(doc, 'book:last-child');
      expect(lastBooks.length).toBe(2); // Last book in fiction, only book in non-fiction
    });

    test('should match :nth-child', () => {
      const secondBook = querySelector(doc, 'book:nth-child(2)');
      expect(secondBook).toBeDefined();
      expect(secondBook?.attributes.get('isbn')).toBe('456');
    });

    test('should match :empty', () => {
      const emptyXml = '<root><empty/><full>text</full></root>';
      const emptyDoc = new StmlParser(emptyXml).parse();
      const empty = querySelectorAll(emptyDoc, ':empty');
      expect(empty.length).toBe(1);
      expect(empty[0]?.tagName).toBe('empty');
    });

    test('should match :root', () => {
      const root = querySelector(doc, ':root');
      expect(root).toBeDefined();
      expect(root?.tagName).toBe('library');
    });

    test('should match :not', () => {
      const notFiction = querySelectorAll(doc, 'section:not(#fiction)');
      expect(notFiction.length).toBe(1);
      expect(notFiction[0]?.attributes.get('id')).toBe('non-fiction');
    });
  });

  describe('matches() function', () => {
    test('should check if element matches selector', () => {
      const fiction = querySelector(doc, '#fiction') as ElementNode;
      expect(matches(fiction, '#fiction')).toBe(true);
      expect(matches(fiction, '.genre-section')).toBe(true);
      expect(matches(fiction, 'section')).toBe(true);
      expect(matches(fiction, '#non-fiction')).toBe(false);
      expect(matches(fiction, 'book')).toBe(false);
    });
  });

  describe('closest() function', () => {
    test('should find closest ancestor matching selector', () => {
      const title = querySelector(doc, 'title') as ElementNode;
      
      const closestBook = closest(title, 'book');
      expect(closestBook).toBeDefined();
      expect(closestBook?.tagName).toBe('book');
      
      const closestSection = closest(title, 'section');
      expect(closestSection).toBeDefined();
      expect(closestSection?.tagName).toBe('section');
      
      const closestLibrary = closest(title, 'library');
      expect(closestLibrary).toBeDefined();
      expect(closestLibrary?.tagName).toBe('library');
    });

    test('should return self if matches', () => {
      const book = querySelector(doc, 'book') as ElementNode;
      const result = closest(book, 'book');
      expect(result).toBe(book);
    });

    test('should return null if no match', () => {
      const title = querySelector(doc, 'title') as ElementNode;
      const result = closest(title, 'nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('Sibling combinators', () => {
    test('should match adjacent sibling with +', () => {
      const xml2 = `
        <root>
          <first/>
          <second/>
          <third/>
        </root>
      `;
      const doc2 = new StmlParser(xml2).parse();
      
      const afterFirst = querySelector(doc2, 'first + second');
      expect(afterFirst).toBeDefined();
      expect(afterFirst?.tagName).toBe('second');
      
      const notAdjacent = querySelector(doc2, 'first + third');
      expect(notAdjacent).toBeNull();
    });

    test('should match general sibling with ~', () => {
      const xml2 = `
        <root>
          <first/>
          <second/>
          <third/>
        </root>
      `;
      const doc2 = new StmlParser(xml2).parse();
      
      const siblings = querySelectorAll(doc2, 'first ~ *');
      expect(siblings.length).toBe(2);
      expect(siblings[0]?.tagName).toBe('second');
      expect(siblings[1]?.tagName).toBe('third');
    });
  });
});