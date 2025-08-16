import { describe, test, expect } from 'bun:test';
import { parseStml, S, expandTransclusions, hasTransclusions } from '../src';
import { NodeType } from '../src/types';

describe('Transclusion', () => {
  describe('Parsing', () => {
    test('should parse transclusion tags', () => {
      const stml = '<root>Before <<#content>> After</root>';
      const doc = parseStml(stml);
      
      expect(doc.rootElement?.children.length).toBe(3);
      expect(doc.rootElement?.children[0]?.type).toBe(NodeType.Text);
      expect(doc.rootElement?.children[1]?.type).toBe(NodeType.Transclusion);
      expect(doc.rootElement?.children[2]?.type).toBe(NodeType.Text);
      
      const transclusion = doc.rootElement?.children[1];
      if (transclusion?.type === NodeType.Transclusion) {
        expect(transclusion.selector).toBe('#content');
      }
    });

    test('should parse multiple transclusions', () => {
      const stml = '<root><<.header>> Middle <<.footer>></root>';
      const doc = parseStml(stml);
      
      const transclusions = doc.rootElement?.children.filter(
        n => n.type === NodeType.Transclusion
      );
      expect(transclusions?.length).toBe(2);
    });

    test('should handle complex selectors', () => {
      const stml = '<root><<div.class[attr="value"] > span>></root>';
      const doc = parseStml(stml);
      
      const transclusion = doc.rootElement?.children[0];
      if (transclusion?.type === NodeType.Transclusion) {
        expect(transclusion.selector).toBe('div.class[attr="value"] > span');
      }
    });
  });

  describe('Fragment transclusion', () => {
    test('should transclude fragment children', () => {
      const stml = `
        <root>
          <#header>
            <h1>Title</h1>
            <p>Subtitle</p>
          </#>
          <main>
            <<#header>>
          </main>
        </root>
      `;
      const doc = S(stml);
      
      expect(doc.hasTransclusions()).toBe(true);
      
      const expanded = doc.expandTransclusions();
      const main = expanded.find('main');
      
      // Fragment transclusion includes only children
      expect(main.html()).toContain('<h1>Title</h1>');
      expect(main.html()).toContain('<p>Subtitle</p>');
      expect(main.html()).not.toContain('<#header>');
    });

    test('# selector transcludes fragments', () => {
      const stml = `
        <root>
          <#>
            <item>One</item>
            <item>Two</item>
          </#>
          <output><<#>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const output = expanded.find('#? output');
      
      // # selector transcludes the fragments themselves (innerHTML since it's a fragment)
      expect(output.html()).toContain('<item>One</item>');
      expect(output.html()).toContain('<item>Two</item>');
    });

    test('should return comment if fragment not found', () => {
      const stml = '<root><<#missing>></root>';
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      expect(expanded.html()).toContain('<!--No matches found for selector: #missing-->');
    });
  });

  describe('Selector transclusion', () => {
    test('should transclude full elements for non-fragment selectors', () => {
      const stml = `
        <root>
          <header class="top">Header Content</header>
          <nav labels="menu">Navigation</nav>
          <main>
            <<.top>>
            <<.menu>>
          </main>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const main = expanded.find('main');
      
      // Non-fragment transclusion includes outerHTML
      expect(main.html()).toContain('<header class="top">Header Content</header>');
      expect(main.html()).toContain('<nav labels="menu">Navigation</nav>');
    });

    test('should transclude multiple matching elements', () => {
      const stml = `
        <root>
          <item labels="include">First</item>
          <item labels="include">Second</item>
          <item labels="exclude">Third</item>
          <result><<.include>></result>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const result = expanded.find('result');
      
      expect(result.html()).toContain('<item labels="include">First</item>');
      expect(result.html()).toContain('<item labels="include">Second</item>');
      expect(result.html()).not.toContain('Third');
    });

    test('should handle complex CSS selectors', () => {
      const stml = `
        <root>
          <section id="content">
            <article featured="true">Article 1</article>
            <article>Article 2</article>
          </section>
          <output><<#content article[featured]>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const output = expanded.find('output');
      
      expect(output.html()).toContain('<article featured>Article 1</article>');
      expect(output.html()).not.toContain('Article 2');
    });

    test('should return comment if selector has no matches', () => {
      const stml = '<root><<.nonexistent>></root>';
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      expect(expanded.html()).toContain('No matches found for selector: .nonexistent');
    });
  });

  describe('Nested transclusion', () => {
    test('should resolve nested transclusions', () => {
      const stml = `
        <root>
          <#part1>Part 1 Content</#>
          <#part2>Start <<#part1>> End</#>
          <output><<#part2>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const output = expanded.find('output');
      
      expect(output.html()).toContain('Start');
      expect(output.html()).toContain('Part 1 Content');
      expect(output.html()).toContain('End');
    });

    test('should detect circular references', () => {
      const stml = `
        <root>
          <#a>A <<#b>></#>
          <#b>B <<#a>></#>
          <output><<#a>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const output = expanded.find('output');
      
      expect(output.html()).toContain('<!-- Circular transclusion detected');
    });

    test('should respect max depth', () => {
      const stml = `
        <root>
          <#deep1>1 <<#deep2>></#>
          <#deep2>2 <<#deep3>></#>
          <#deep3>3 <<#deep4>></#>
          <#deep4>4</#>
          <output><<#deep1>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions({ maxDepth: 2 });
      const output = expanded.find('output');
      
      expect(output.html()).toContain('<!-- Maximum transclusion depth reached -->');
    });
  });

  describe('Serialization', () => {
    test('should serialize unexpanded transclusions', () => {
      const stml = '<root><<#content>></root>';
      const doc = S(stml);
      
      const serialized = doc.toString();
      expect(serialized).toContain('<<#content>>');
    });

    test('should format transclusions properly', () => {
      const stml = '<root><<.label>></root>';
      const doc = S(stml);
      
      const formatted = doc.format();
      expect(formatted).toBe('<root>\n  <<.label>>\n</root>');
    });

    test('should expand and format', () => {
      const stml = `
        <root>
          <#content>Hello World</#>
          <output><<#content>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.toExpandedString();
      expect(expanded).toContain('Hello World');
      expect(expanded).not.toContain('<<#content>>');
    });
  });

  describe('hasTransclusions', () => {
    test('should detect transclusions', () => {
      const withTransclusion = S('<root><<#test>></root>');
      const withoutTransclusion = S('<root>Normal content</root>');
      
      expect(withTransclusion.hasTransclusions()).toBe(true);
      expect(withoutTransclusion.hasTransclusions()).toBe(false);
    });

    test('should detect nested transclusions', () => {
      const stml = '<root><deep><nested><<.label>></nested></deep></root>';
      const doc = S(stml);
      
      expect(doc.hasTransclusions()).toBe(true);
    });
  });

  describe('Raw content and transclusion', () => {
    test('should not parse transclusions in raw content', () => {
      const stml = '<code!>Example: <<#content>></code>';
      const doc = S(stml);
      
      expect(doc.hasTransclusions()).toBe(false);
      expect(doc.find('code').text()).toBe('Example: <<#content>>');
    });

    test('should transclude raw content elements', () => {
      const stml = `
        <root>
          <code! labels="example">if (x < 10) { return true; }</code>
          <output><<.example>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const output = expanded.find('output');
      
      expect(output.html()).toContain('<code!');
      expect(output.html()).toContain('if (x < 10)');
    });
  });

  describe('Mixed content transclusion', () => {
    test('should preserve order of transcluded content', () => {
      const stml = `
        <root>
          <item order="1">First</item>
          <item order="2">Second</item>
          <item order="3">Third</item>
          <output><<item[order="2"]>> <<item[order="1"]>> <<item[order="3"]>></output>
        </root>
      `;
      const doc = S(stml);
      
      const expanded = doc.expandTransclusions();
      const outputHtml = expanded.find('output').html();
      
      // Check that order is as specified in transclusions
      const output = typeof outputHtml === 'string' ? outputHtml : outputHtml.toString();
      const secondPos = output.indexOf('Second');
      const firstPos = output.indexOf('First');
      const thirdPos = output.indexOf('Third');
      
      expect(secondPos).toBeLessThan(firstPos);
      expect(firstPos).toBeLessThan(thirdPos);
    });
  });
});