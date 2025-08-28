import { describe, test, expect } from 'bun:test';
import { TaxonomyBuilder } from '../src/taxonomy';
import { parseStml, S } from '../src';

describe('TaxonomyBuilder', () => {
  test('basic tag taxonomy', () => {
    const builder = new TaxonomyBuilder();
    
    const doc1 = parseStml(`
      <article>
        <header id="main">
          <h1>Title</h1>
        </header>
        <section>
          <p>Content</p>
        </section>
      </article>
    `);
    
    builder.addDocument(doc1);
    
    const taxonomy = builder.getTaxonomy();
    expect(taxonomy.tags.has('article')).toBe(true);
    expect(taxonomy.tags.has('header')).toBe(true);
    expect(taxonomy.tags.has('h1')).toBe(true);
    expect(taxonomy.tags.has('section')).toBe(true);
    expect(taxonomy.tags.has('p')).toBe(true);
    
    const headerInfo = taxonomy.tags.get('header')!;
    expect(headerInfo.occurrences).toBe(1);
    expect(headerInfo.attributes.has('id')).toBe(true);
  });

  test('required vs optional attributes', () => {
    const builder = new TaxonomyBuilder();
    
    // First doc: button with class
    builder.addDocument(parseStml(`
      <div>
        <button class="primary">Click 1</button>
        <button class="secondary">Click 2</button>
      </div>
    `));
    
    // Second doc: button with and without class
    builder.addDocument(parseStml(`
      <div>
        <button class="danger">Delete</button>
        <button>Plain</button>
      </div>
    `));
    
    const taxonomy = builder.getTaxonomy();
    const buttonInfo = taxonomy.tags.get('button')!;
    
    expect(buttonInfo.occurrences).toBe(4);
    
    const classAttr = buttonInfo.attributes.get('class')!;
    expect(classAttr.required).toBe(false); // Not all buttons have class
    expect(classAttr.occurrences).toBe(3);
    expect(classAttr.values.size).toBe(3); // primary, secondary, danger
  });

  test('required vs optional children', () => {
    const builder = new TaxonomyBuilder();
    
    // All lists have items
    builder.addDocument(parseStml(`
      <ul>
        <li>Item 1</li>
        <li>Item 2</li>
      </ul>
    `));
    
    builder.addDocument(parseStml(`
      <ul>
        <li>Item A</li>
      </ul>
    `));
    
    // This list has no items
    builder.addDocument(parseStml(`
      <ul></ul>
    `));
    
    const taxonomy = builder.getTaxonomy();
    const ulInfo = taxonomy.tags.get('ul')!;
    
    expect(ulInfo.occurrences).toBe(3);
    
    const liChild = ulInfo.children.get('li')!;
    expect(liChild.required).toBe(false); // Not all ul have li
    expect(liChild.occurrences).toBe(2); // 2 out of 3 ul elements have li
  });

  test('label hierarchy', () => {
    const builder = new TaxonomyBuilder();
    
    builder.addDocument(parseStml(`
      <div labels="ui::button::primary">Primary Button</div>
      <div labels="ui::button::secondary">Secondary Button</div>
      <div labels="ui::form::input">Input Field</div>
      <div labels="theme::dark">Dark Theme</div>
    `));
    
    const taxonomy = builder.getTaxonomy();
    
    // Check ui namespace
    expect(taxonomy.labels.children.has('ui')).toBe(true);
    const uiNode = taxonomy.labels.children.get('ui')!;
    expect(uiNode.occurrences).toBe(3); // 3 elements with ui:: namespace
    
    // Check ui::button
    expect(uiNode.children.has('button')).toBe(true);
    const buttonNode = uiNode.children.get('button')!;
    expect(buttonNode.occurrences).toBe(2);
    
    // Check ui::button::primary
    expect(buttonNode.children.has('primary')).toBe(true);
    expect(buttonNode.children.has('secondary')).toBe(true);
  });

  test('fragments in taxonomy', () => {
    const builder = new TaxonomyBuilder();
    
    builder.addDocument(parseStml(`
      <root>
        <#header>
          <h1>Title</h1>
          <nav>Menu</nav>
        </#>
        <#footer>
          <p>Copyright</p>
        </#>
        <<#header>>
      </root>
    `));
    
    const taxonomy = builder.getTaxonomy();
    
    expect(taxonomy.fragments.has('#header')).toBe(true);
    expect(taxonomy.fragments.has('#footer')).toBe(true);
    
    const headerFrag = taxonomy.fragments.get('#header')!;
    expect(headerFrag.children.has('h1')).toBe(true);
    expect(headerFrag.children.has('nav')).toBe(true);
  });

  test('namespace prefixes', () => {
    const builder = new TaxonomyBuilder();
    
    builder.addDocument(parseStml(`
      <root>
        <svg:circle cx="50" cy="50" r="40"/>
        <svg:rect width="100" height="50"/>
        <custom:element>Content</custom:element>
      </root>
    `));
    
    const taxonomy = builder.getTaxonomy();
    
    expect(taxonomy.tags.has('svg:circle')).toBe(true);
    expect(taxonomy.tags.has('svg:rect')).toBe(true);
    expect(taxonomy.tags.has('custom:element')).toBe(true);
    
    const circleInfo = taxonomy.tags.get('svg:circle')!;
    expect(circleInfo.namespacePrefix).toBe('svg');
    expect(circleInfo.attributes.has('cx')).toBe(true);
    expect(circleInfo.attributes.has('cy')).toBe(true);
    expect(circleInfo.attributes.has('r')).toBe(true);
  });

  test('parent tracking', () => {
    const builder = new TaxonomyBuilder();
    
    builder.addDocument(parseStml(`
      <article>
        <p>In article</p>
      </article>
      <section>
        <p>In section</p>
      </section>
      <div>
        <p>In div</p>
      </div>
    `));
    
    const taxonomy = builder.getTaxonomy();
    const pInfo = taxonomy.tags.get('p')!;
    
    expect(pInfo.parents.size).toBe(3);
    expect(pInfo.parents.has('article')).toBe(true);
    expect(pInfo.parents.has('section')).toBe(true);
    expect(pInfo.parents.has('div')).toBe(true);
  });

  test('STML output format', () => {
    const builder = new TaxonomyBuilder();
    
    builder.addDocument(parseStml(`
      <article labels="post featured">
        <h1 id="title">Main Title</h1>
        <p class="intro">Introduction</p>
        <p>Body text</p>
      </article>
    `));
    
    const stmlOutput = builder.toStml();
    const taxonomy = S(stmlOutput);
    
    // Check structure
    expect(taxonomy.find('taxonomy').length).toBe(1);
    expect(taxonomy.find('summary').length).toBe(1);
    expect(taxonomy.find('tags').length).toBe(1);
    expect(taxonomy.find('labels').length).toBe(1);
    
    // Check tag entries
    expect(taxonomy.find('tag[name="article"]').length).toBe(1);
    expect(taxonomy.find('tag[name="h1"]').length).toBe(1);
    expect(taxonomy.find('tag[name="p"]').length).toBe(1);
    
    // Check attributes documentation
    const h1Tag = taxonomy.find('tag[name="h1"]');
    expect(h1Tag.find('attr[name="id"]').length).toBe(1);
  });

  test('multiple documents affect required flags', () => {
    const builder = new TaxonomyBuilder();
    
    // Doc 1: div always has class
    builder.addDocument(parseStml(`
      <root>
        <div class="container">Content</div>
        <div class="wrapper">More</div>
      </root>
    `));
    
    // Doc 2: div always has class
    builder.addDocument(parseStml(`
      <root>
        <div class="box">Box content</div>
      </root>
    `));
    
    // Doc 3: div without class breaks the pattern
    builder.addDocument(parseStml(`
      <root>
        <div>No class</div>
      </root>
    `));
    
    const taxonomy = builder.getTaxonomy();
    const divInfo = taxonomy.tags.get('div')!;
    const classAttr = divInfo.attributes.get('class');
    
    // Class is not required because one div doesn't have it
    expect(classAttr?.required).toBe(false);
  });

  test('reset builder', () => {
    const builder = new TaxonomyBuilder();
    
    builder.addDocument(parseStml('<div>Test</div>'));
    expect(builder.getTaxonomy().tags.size).toBeGreaterThan(0);
    
    builder.reset();
    expect(builder.getTaxonomy().tags.size).toBe(0);
    expect(builder.getTaxonomy().totalDocuments).toBe(0);
  });
});