import { describe, test, expect } from 'bun:test';
import { parseStml, toStmlString } from '../src';
import { S } from '../src';
import type { ElementNode } from '../src/types';
import { isElement, getElementById } from '../src/utils';

describe('Fragment tags', () => {
  describe('Anonymous fragments', () => {
    test('should parse anonymous fragment tag', () => {
      const stml = '<#>Content inside fragment</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.tagName).toBe('#');
      expect(fragment.fragmentId).toBeUndefined();
      expect(fragment.children.length).toBe(1);
    });

    test('should parse anonymous fragment with nested elements', () => {
      const stml = `<#>
        <div>First</div>
        <div>Second</div>
      </#>`;
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      // Filter out text nodes that are just whitespace
      const elements = fragment.children.filter((child: any) => child.type === 'Element');
      expect(elements.length).toBe(2);
    });

    test('should parse anonymous fragment with labels', () => {
      const stml = '<# labels="wrapper container">Content</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.attributes.get('labels')).toBe('wrapper container');
    });

    test('should serialize anonymous fragment', () => {
      const stml = '<#>Content</#>';
      const doc = parseStml(stml);
      const serialized = toStmlString(doc.rootElement!);
      
      expect(serialized).toBe('<#>Content</#>');
    });

    test('should handle self-closing anonymous fragment', () => {
      const stml = '<#/>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.children.length).toBe(0);
      
      const serialized = toStmlString(fragment);
      expect(serialized).toBe('<#/>');
    });
  });

  describe('Named fragments', () => {
    test('should parse fragment with ID', () => {
      const stml = '<#my-fragment>Content</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.tagName).toBe('#');
      expect(fragment.fragmentId).toBe('my-fragment');
    });

    test('should parse fragment with hyphenated ID', () => {
      const stml = '<#header-wrapper>Header content</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.fragmentId).toBe('header-wrapper');
    });

    test('should parse fragment with underscore in ID', () => {
      const stml = '<#my_fragment_123>Content</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.fragmentId).toBe('my_fragment_123');
    });

    test('should parse fragment with ID and labels', () => {
      const stml = '<#sidebar labels="left-panel collapsible">Menu items</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.fragmentId).toBe('sidebar');
      expect(fragment.attributes.get('labels')).toBe('left-panel collapsible');
    });

    test('should serialize fragment with ID', () => {
      const stml = '<#my-section>Content</#>';
      const doc = parseStml(stml);
      const serialized = toStmlString(doc.rootElement!);
      
      expect(serialized).toBe('<#my-section>Content</#>');
    });

    test('should handle self-closing fragment with ID', () => {
      const stml = '<#placeholder/>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.fragmentId).toBe('placeholder');
      expect(fragment.children.length).toBe(0);
      
      const serialized = toStmlString(fragment);
      expect(serialized).toBe('<#placeholder/>');
    });
  });

  describe('Complex nesting', () => {
    test('should handle fragments inside regular elements', () => {
      const stml = `<article>
        <#header-section>
          <h1>Title</h1>
        </#>
        <#>
          <p>Anonymous content</p>
        </#>
      </article>`;
      
      const doc = parseStml(stml);
      const article = doc.rootElement!;
      const elements = article.children.filter((child: any) => child.type === 'Element') as ElementNode[];
      
      expect(elements.length).toBe(2);
      expect(elements[0]?.isFragment).toBe(true);
      expect(elements[0]?.fragmentId).toBe('header-section');
      expect(elements[1]?.isFragment).toBe(true);
      expect(elements[1]?.fragmentId).toBeUndefined();
    });

    test('should handle nested fragments', () => {
      const stml = `<#outer>
        <#inner>
          <span>Deep content</span>
        </#>
      </#>`;
      
      const doc = parseStml(stml);
      const outer = doc.rootElement!;
      expect(outer.isFragment).toBe(true);
      expect(outer.fragmentId).toBe('outer');
      
      const inner = outer.children.find((child: any) => child.type === 'Element' && child.isFragment) as ElementNode | undefined;
      expect(inner).toBeDefined();
      expect(inner?.fragmentId).toBe('inner');
    });

    test('should handle fragments with various attributes', () => {
      const stml = '<#wrapper labels="container" data-test="value" hidden>Content</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.attributes.get('labels')).toBe('container');
      expect(fragment.attributes.get('data-test')).toBe('value');
      expect(fragment.attributes.get('hidden')).toBe('true');
    });
  });

  describe('Fluent API with fragments', () => {
    test('should find fragments with CSS selectors', () => {
      const stml = `<root>
        <# labels="section">Section 1</#>
        <#named labels="section">Section 2</#>
        <div>Not a fragment</div>
      </root>`;
      
      const doc = S(stml);
      
      // Find all fragments with .section label
      const sections = doc.find('.section');
      expect(sections.length).toBe(2);
    });

    test('should manipulate fragments with fluent API', () => {
      const stml = '<#>Original content</#>';
      const doc = S(stml);
      
      doc.root().append('<p>New paragraph</p>');
      doc.root().addClass('modified');
      
      const rootDoc = parseStml(doc.toString());
      const rootElement = rootDoc.rootElement as ElementNode;
      expect(rootElement?.isFragment).toBe(true);
      expect(rootElement?.attributes.get('labels')).toContain('modified');
      expect(rootElement?.children.length).toBe(2); // Original text + new paragraph
    });

    test('should handle fragment selectors', () => {
      const stml = `<root>
        <#header>Header</#>
        <#content>Content</#>
        <#footer>Footer</#>
      </root>`;
      
      const doc = S(stml);
      
      // We can't select by tagName since they're all '#', but we can use other methods
      const fragments = doc.root().children().filter((node: any) => {
        return node.isFragment === true;
      });
      
      expect(fragments.length).toBe(3);
    });
  });

  describe('Fragment ID querying', () => {
    test('should find fragment by fragmentId using getElementById', () => {
      const stml = `<root>
        <#header>Header content</#>
        <div id="regular">Regular div</div>
      </root>`;
      
      const doc = parseStml(stml);
      
      // Should find fragment by its fragmentId
      const fragment = getElementById(doc, 'header');
      expect(fragment).toBeDefined();
      expect(fragment?.isFragment).toBe(true);
      expect(fragment?.fragmentId).toBe('header');
      
      // Should still find regular elements by id
      const div = getElementById(doc, 'regular');
      expect(div).toBeDefined();
      expect(div?.isFragment).toBeFalsy();
    });

    test('should find fragment by fragmentId using CSS ID selector', () => {
      const stml = `<root>
        <#sidebar>Sidebar content</#>
        <#main-content>Main content</#>
        <div id="footer">Footer</div>
      </root>`;
      
      const doc = S(stml);
      
      // Should find fragments by their fragmentId
      const sidebar = doc.find('#sidebar');
      expect(sidebar.length).toBe(1);
      expect(sidebar.first().text()).toBe('Sidebar content');
      
      const mainContent = doc.find('#main-content');
      expect(mainContent.length).toBe(1);
      expect(mainContent.first().text()).toBe('Main content');
      
      // Should still find regular elements
      const footer = doc.find('#footer');
      expect(footer.length).toBe(1);
      expect(footer.first().text()).toBe('Footer');
    });

    test('fragment ID should not conflict with regular ID attribute', () => {
      const stml = `<root>
        <#test>Fragment with ID 'test'</#>
        <div id="test">Div with ID 'test'</div>
      </root>`;
      
      const doc = parseStml(stml);
      
      // getElementById should find the first match (fragment comes first)
      const found = getElementById(doc, 'test');
      expect(found).toBeDefined();
      expect(found?.isFragment).toBe(true);
      
      // CSS selector should find both
      const fluent = S(stml);
      const matches = fluent.find('#test');
      expect(matches.length).toBe(2);
    });
  });

  describe('Fragment pseudo-class selectors', () => {
    test('should select fragments with :is(fragment)', () => {
      const stml = `<root>
        <#header>Header</#>
        <div>Regular div</div>
        <#content>Content</#>
        <span>Regular span</span>
        <#footer>Footer</#>
      </root>`;
      
      const doc = S(stml);
      
      // Select only fragments
      const fragments = doc.find(':is(fragment)');
      expect(fragments.length).toBe(3);
      
      // Verify all matched elements are fragments
      fragments.each((node: any) => {
        expect(node.isFragment).toBe(true);
      });
    });

    test('should exclude fragments with :not(fragment)', () => {
      const stml = `<root>
        <#header>Header</#>
        <div>Regular div</div>
        <#content>Content</#>
        <span>Regular span</span>
        <#footer>Footer</#>
      </root>`;
      
      const doc = S(stml);
      
      // Select everything except fragments (and root)
      const nonFragments = doc.find('root > :not(fragment)');
      expect(nonFragments.length).toBe(2);
      
      // Verify none of the matched elements are fragments
      nonFragments.each((node: any) => {
        expect(node.isFragment).toBeFalsy();
      });
    });

    test('should combine fragment pseudo-class with other selectors', () => {
      const stml = `<root>
        <#header labels="section">Header</#>
        <div labels="section">Regular div</div>
        <#content labels="main">Content</#>
        <#sidebar labels="section">Sidebar</#>
      </root>`;
      
      const doc = S(stml);
      
      // Find fragments with 'section' label
      const fragmentSections = doc.find(':is(fragment).section');
      expect(fragmentSections.length).toBe(2);
      
      // Find non-fragments with 'section' label
      const regularSections = doc.find(':not(fragment).section');
      expect(regularSections.length).toBe(1);
      expect(regularSections.first().tagName()).toBe('div');
    });

    test('should work with complex selectors', () => {
      const stml = `<article>
        <#header-wrapper>
          <h1>Title</h1>
        </#>
        <#content-wrapper>
          <p>Paragraph 1</p>
          <#nested>
            <p>Nested paragraph</p>
          </#>
        </#>
        <footer>
          <p>Footer text</p>
        </footer>
      </article>`;
      
      const doc = S(stml);
      
      // Find all fragments that are direct children of article
      const directFragments = doc.find('article > :is(fragment)');
      expect(directFragments.length).toBe(2);
      
      // Find all p tags that are not inside fragments
      const regularParagraphs = doc.find(':not(fragment) > p');
      expect(regularParagraphs.length).toBe(1);
      expect(regularParagraphs.first().text()).toBe('Footer text');
      
      // Find nested fragments
      const nestedFragments = doc.find(':is(fragment) :is(fragment)');
      expect(nestedFragments.length).toBe(1);
    });
  });

  describe('Edge cases', () => {
    test('should handle empty fragment ID gracefully', () => {
      // This should be treated as anonymous fragment
      const stml = '<#>Content</#>';
      const doc = parseStml(stml);
      const fragment = doc.rootElement!;
      
      expect(fragment.isFragment).toBe(true);
      expect(fragment.fragmentId).toBeUndefined();
    });

    test('should preserve fragment structure on round-trip', () => {
      const stml = `<root>
  <#wrapper labels="container">
    <#header-section>
      <h1>Title</h1>
    </#>
    <#>
      <p>Content</p>
    </#>
  </#>
</root>`;
      
      const doc = parseStml(stml);
      const serialized = toStmlString(doc);
      const reparsed = parseStml(serialized);
      
      // Check that the structure is preserved
      const wrapper = reparsed.rootElement!.children.find((c: any) => isElement(c) && c.isFragment) as ElementNode | undefined;
      expect(wrapper).toBeDefined();
      expect(wrapper?.fragmentId).toBe('wrapper');
      expect(wrapper?.attributes.get('labels')).toBe('container');
      
      const innerFragments = (wrapper?.children.filter((c: any) => isElement(c) && c.isFragment) || []) as ElementNode[];
      expect(innerFragments.length).toBe(2);
      expect(innerFragments[0]?.fragmentId).toBe('header-section');
      expect(innerFragments[1]?.fragmentId).toBeUndefined();
    });
  });
});