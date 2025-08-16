import { describe, test, expect } from 'bun:test';
import { S } from '../src';

describe('UUID/NID Transclusion', () => {
  test('UUID selector transclusion with whitespace', () => {
    const stml = `
<root>
  <template uuid="abc12345-0000-0000-0000-000000000000">
    <h1>Template Content</h1>
  </template>
  <placeholder><< ##abc12 >></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    // The transclusion should be resolved
    const placeholder = expanded.find('placeholder').first();
    expect(placeholder?.html()).toContain('<template uuid="abc12345-0000-0000-0000-000000000000">');
    expect(placeholder?.html()).toContain('Template Content');
  });

  test('NID selector transclusion', () => {
    const stml = `
<root>
  <component nid="K8N3P5X-7Y9A2B4-C6D8E1F">
    <p>Component with NID</p>
  </component>
  <placeholder><<##K8N3P>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    expect(placeholder?.html()).toContain('Component with NID');
  });

  test('Fragment with UUID transclusion returns innerHTML only', () => {
    const stml = `
<root>
  <#section uuid="frag-uuid-1234-5678-9000">
    <h2>Fragment Title</h2>
    <p>Fragment content</p>
  </#>
  <placeholder><<##frag>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Should contain the innerHTML (children) but not the fragment tag itself
    expect(html).toContain('<h2>Fragment Title</h2>');
    expect(html).toContain('<p>Fragment content</p>');
    expect(html).not.toContain('<#section');
  });

  test('Regular element with UUID transclusion returns outerHTML', () => {
    const stml = `
<root>
  <div uuid="elem-uuid-1234-5678-9000">
    <p>Regular element content</p>
  </div>
  <placeholder><<##elem>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Should contain the outerHTML (including the div tag)
    expect(html).toContain('<div uuid="elem-uuid-1234-5678-9000">');
    expect(html).toContain('<p>Regular element content</p>');
    expect(html).toContain('</div>');
  });

  test('Multiple matches for UUID prefix', () => {
    const stml = `
<root>
  <item uuid="abc10000-0000-0000-0000-000000000000">Item 1</item>
  <item uuid="abc20000-0000-0000-0000-000000000000">Item 2</item>
  <placeholder><<##abc>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Should contain both items
    expect(html).toContain('Item 1');
    expect(html).toContain('Item 2');
  });

  test('UUID transclusion with no matches', () => {
    const stml = `
<root>
  <item uuid="abc12345-0000-0000-0000-000000000000">Item</item>
  <placeholder><<##xyz>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Should contain error comment
    expect(html).toContain('<!--No matches found for selector: ##xyz-->');
  });

  test('Fragment with NID transclusion', () => {
    const stml = `
<root>
  <#card nid="CARD123-ABCDEFG-HIJKLMN">
    <h3>Card Title</h3>
    <p>Card content</p>
  </#>
  <placeholder><<##CARD123>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Fragment should return innerHTML only
    expect(html).toContain('<h3>Card Title</h3>');
    expect(html).toContain('<p>Card content</p>');
    expect(html).not.toContain('<#card');
  });

  test('Mixed UUID and regular selectors in transclusion', () => {
    const stml = `
<root>
  <item uuid="abc12345-0000-0000-0000-000000000000" labels="primary">Primary Item</item>
  <placeholder><<##abc.primary>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Should find the item that matches both selectors
    expect(html).toContain('Primary Item');
  });

  test('UUID transclusion preserves dash-ignoring behavior', () => {
    const stml = `
<root>
  <item uuid="550e8400-e29b-41d4-a716-446655440000">Item with dashes</item>
  <placeholder><<##550e-8400>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Should find the item even with different dash placement
    expect(html).toContain('Item with dashes');
  });

  test('NID transclusion with O/0 interchangeability', () => {
    const stml = `
<root>
  <item nid="ABC0123-XYZ4567-DEF8901">Item with 0</item>
  <placeholder><<##ABCO123>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    const placeholder = expanded.find('placeholder').first();
    const html = placeholder?.html() || '';
    
    // Should find the item with O in selector matching 0 in NID
    expect(html).toContain('Item with 0');
  });
});