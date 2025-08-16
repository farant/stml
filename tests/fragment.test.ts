import { describe, test, expect } from 'bun:test';
import { S } from '../src';

describe('Fragment Selectors (Simplified)', () => {
  describe('Fragment blocking', () => {
    test('selectors do not match inside fragments by default', () => {
      const stml = `
<root>
  <div labels="item">Outside</div>
  <#fragment>
    <div labels="item">Inside Fragment</div>
  </#>
</root>`;
      
      const doc = S(stml);
      
      // Regular selector should not match inside fragment
      const items = doc.find('.item');
      expect(items.length).toBe(1);
      expect(items.text()).toBe('Outside');
    });

    test('#? modifier includes fragments in traversal', () => {
      const stml = `
<root>
  <div labels="item">Outside</div>
  <#fragment>
    <div labels="item">Inside Fragment</div>
  </#>
</root>`;
      
      const doc = S(stml);
      
      // #? makes selector traverse into fragments
      const items = doc.find('#? .item');
      expect(items.length).toBe(2);
    });
  });

  describe('Fragment selection', () => {
    test('# selects fragment elements', () => {
      const stml = `
<root>
  <#header>Header Fragment</#>
  <#footer>Footer Fragment</#>
  <div>Not a fragment</div>
</root>`;
      
      const doc = S(stml);
      
      // # should match all fragments
      const fragments = doc.find('#');
      expect(fragments.length).toBe(2);
    });

    test('#id selects both regular elements and fragments with that ID', () => {
      const stml = `
<root>
  <div id="header">Regular Header</div>
  <#header>Fragment Header</#>
  <#footer>Footer Content</#>
</root>`;
      
      const doc = S(stml);
      
      // #header should match both the div and the fragment
      const headers = doc.find('#header');
      expect(headers.length).toBe(2);
    });

    test('fragments can be selected with descendant selectors', () => {
      const stml = `
<root>
  <parent>
    <#section>Fragment in parent</#>
  </parent>
  <#other>Other fragment</#>
</root>`;
      
      const doc = S(stml);
      
      // parent # selects fragments under parent
      const fragments = doc.find('parent #');
      expect(fragments.length).toBe(1);
      expect(fragments.text()).toBe('Fragment in parent');
    });
  });

  describe('Traversal with fragments', () => {
    test('can find elements in specific fragments using #id', () => {
      const stml = `
<root>
  <#section1>
    <div labels="item">Section 1 Item</div>
  </#>
  <#section2>
    <div labels="item">Section 2 Item</div>
  </#>
</root>`;
      
      const doc = S(stml);
      
      // Find section2 fragment
      const section2 = doc.find('#section2');
      expect(section2.length).toBe(1);
      
      // To find items inside a specific fragment, we need #? to traverse into it
      // The fragment itself is found, but .item inside needs traversal permission
      const items = doc.find('#? .item');
      expect(items.length).toBe(2); // Both items
      
      // Or we can use the fragment's find method
      const section2Items = section2.find('#? .item');
      expect(section2Items.length).toBe(1);
      expect(section2Items.text()).toBe('Section 2 Item');
    });

    test('nested fragments block by default', () => {
      const stml = `
<root>
  <#outer>
    <div labels="item">Outer Item</div>
    <#inner>
      <div labels="item">Inner Item</div>
    </#>
  </#>
</root>`;
      
      const doc = S(stml);
      
      // Without #?, only finds fragments themselves
      const items = doc.find('.item');
      expect(items.length).toBe(0); // All items are in fragments
      
      // With #?, finds all items
      const allItems = doc.find('#? .item');
      expect(allItems.length).toBe(2);
    });
  });

  describe('UUID/NID selectors with fragments', () => {
    test('##uuid selector matches fragments with UUID', () => {
      const stml = `
<root>
  <#template uuid="abc12345-0000-0000-0000-000000000000">
    <div labels="item">Template Item</div>
  </#>
  <div uuid="def67890-0000-0000-0000-000000000000">Regular div</div>
</root>`;
      
      const doc = S(stml);
      
      // ##abc should match the fragment
      const matches = doc.find('##abc');
      expect(matches.length).toBe(1);
      expect(matches.first()?.attr('uuid')).toContain('abc12345');
      
      // ##def should match the div
      const divMatches = doc.find('##def');
      expect(divMatches.length).toBe(1);
    });

    test('##nid selector matches fragments with NID', () => {
      const stml = `
<root>
  <#component nid="K8N3P5X-7Y9A2B4-C6D8E1F">
    <div labels="item">Component Item</div>
  </#>
</root>`;
      
      const doc = S(stml);
      
      const matches = doc.find('##K8N3P');
      expect(matches.length).toBe(1);
    });
  });

  describe('Transclusion with fragments', () => {
    test('transclusion respects fragment boundaries by default', () => {
      const stml = `
<root>
  <div labels="item">Root Item</div>
  <#section>
    <div labels="item">Section Item</div>
  </#>
  <output><<.item>></output>
</root>`;
      
      const doc = S(stml);
      const expanded = doc.expandTransclusions();
      
      // Should only transclude root item
      const output = expanded.find('#? output').first();
      const html = output?.html() || '';
      
      expect(html).toContain('Root Item');
      expect(html).not.toContain('Section Item');
    });

    test('transclusion with #? includes fragments', () => {
      const stml = `
<root>
  <div labels="item">Root Item</div>
  <#section>
    <div labels="item">Section Item</div>
  </#>
  <output><<#? .item>></output>
</root>`;
      
      const doc = S(stml);
      const expanded = doc.expandTransclusions();
      
      // Should transclude all items
      const output = expanded.find('#? output').first();
      const html = output?.html() || '';
      
      expect(html).toContain('Root Item');
      expect(html).toContain('Section Item');
    });
  });
});