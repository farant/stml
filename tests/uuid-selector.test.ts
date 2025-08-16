import { describe, test, expect } from 'bun:test';
import { S } from '../src';

describe('UUID Prefix Selector', () => {
  test('basic UUID prefix matching with ##', () => {
    const stml = `
<root>
  <item uuid="550e8400-e29b-41d4-a716-446655440000">Item 1</item>
  <item uuid="6ba7b810-9dad-11d1-80b4-00c04fd430c8">Item 2</item>
  <item uuid="550e9000-e29b-41d4-a716-446655440001">Item 3</item>
</root>`;
    
    const doc = S(stml);
    
    // Match by prefix
    const match1 = doc.find('##550e');
    expect(match1.length).toBe(2); // Matches both items starting with 550e
    
    const match2 = doc.find('##6ba7b810');
    expect(match2.length).toBe(1);
    expect(match2.text()).toBe('Item 2');
  });

  test('UUID prefix ignores dashes in selector', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000">Content</item>`;
    const doc = S(stml);
    
    // Can write prefix with or without dashes
    expect(doc.find('##550e8400').length).toBe(1);
    expect(doc.find('##550e-8400').length).toBe(1);
    expect(doc.find('##550e8400-e29b').length).toBe(1);
    expect(doc.find('##550e8400e29b').length).toBe(1);
  });

  test('UUID prefix is case insensitive', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000">Content</item>`;
    const doc = S(stml);
    
    expect(doc.find('##550E8400').length).toBe(1);
    expect(doc.find('##550e8400').length).toBe(1);
    expect(doc.find('##550E8400-E29B').length).toBe(1);
  });

  test('short UUID prefix for unique matching', () => {
    const stml = `
<root>
  <item uuid="a50e8400-e29b-41d4-a716-446655440000">Item A</item>
  <item uuid="b50e8400-e29b-41d4-a716-446655440000">Item B</item>
  <item uuid="c50e8400-e29b-41d4-a716-446655440000">Item C</item>
</root>`;
    
    const doc = S(stml);
    
    // Just enough characters to uniquely identify
    expect(doc.find('##a').length).toBe(1);
    expect(doc.find('##a').text()).toBe('Item A');
    
    expect(doc.find('##b5').length).toBe(1);
    expect(doc.find('##b5').text()).toBe('Item B');
  });

  test('UUID selector with other selectors', () => {
    const stml = `
<root>
  <item uuid="550e8400-e29b-41d4-a716-446655440000" labels="primary">Primary</item>
  <item uuid="6ba7b810-9dad-11d1-80b4-00c04fd430c8" labels="secondary">Secondary</item>
  <other uuid="550e8400-ffff-ffff-ffff-ffffffffffff">Other</other>
</root>`;
    
    const doc = S(stml);
    
    // Combine with tag selector
    expect(doc.find('item##550e8').length).toBe(1);
    expect(doc.find('item##550e8').text()).toBe('Primary');
    
    // Combine with class selector
    expect(doc.find('##550e8.primary').length).toBe(1);
    expect(doc.find('.secondary##6ba7b').length).toBe(1);
  });

  test('UUID selector in complex selectors', () => {
    const stml = `
<root>
  <parent>
    <child uuid="abc12345-0000-0000-0000-000000000000">Nested</child>
  </parent>
  <child uuid="def67890-0000-0000-0000-000000000000">Direct</child>
</root>`;
    
    const doc = S(stml);
    
    // With descendant combinator
    expect(doc.find('parent ##abc').length).toBe(1);
    expect(doc.find('parent ##abc').text()).toBe('Nested');
    
    // With child combinator
    expect(doc.find('root > ##def').length).toBe(1);
    expect(doc.find('root > ##def').text()).toBe('Direct');
  });

  test('no match when UUID prefix not found', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000">Content</item>`;
    const doc = S(stml);
    
    expect(doc.find('##xyz').length).toBe(0);
    expect(doc.find('##999').length).toBe(0);
  });

  test.skip('UUID selector works with transclusion', () => {
    // TODO: Transclusion with UUID selectors needs debugging
    const stml = `
<root>
  <template uuid="abc12345-0000-0000-0000-000000000000">
    <h1>Template Content</h1>
  </template>
  <placeholder><<##abc12>></placeholder>
</root>`;
    
    const doc = S(stml);
    const expanded = doc.expandTransclusions();
    
    // The transclusion should be resolved
    const placeholder = expanded.find('placeholder').first();
    expect(placeholder?.children().length).toBeGreaterThan(0);
    expect(placeholder?.html()).toContain('Template Content');
  });

  test.skip('UUID selector with fragments', () => {
    // TODO: Fragments with uuid attributes need special handling
    const stml = `
<root>
  <#section uuid="frag-uuid-1234-5678-9000">Fragment content</#>
  <regular uuid="elem-uuid-1234-5678-9000">Regular element</regular>
</root>`;
    
    const doc = S(stml);
    
    expect(doc.find('##frag').length).toBe(1);
    expect(doc.find('##frag').text()).toBe('Fragment content');
    
    expect(doc.find('##elem').length).toBe(1);
    expect(doc.find('##elem').text()).toBe('Regular element');
  });

  test('UUID prefix ambiguity resolution', () => {
    const stml = `
<root>
  <item uuid="aa000000-0000-0000-0000-000000000000">AA</item>
  <item uuid="aaa00000-0000-0000-0000-000000000000">AAA</item>
  <item uuid="aaaa0000-0000-0000-0000-000000000000">AAAA</item>
</root>`;
    
    const doc = S(stml);
    
    // Prefix 'aa' matches all three
    expect(doc.find('##aa').length).toBe(3);
    
    // More specific prefixes
    expect(doc.find('##aa0').length).toBe(1);
    expect(doc.find('##aaa0').length).toBe(1);
    expect(doc.find('##aaaa').length).toBe(1);
  });

  test('UUID selector with auto-generated UUIDs', () => {
    const stml = `
<root>
  <item uuid>Item 1</item>
  <item uuid>Item 2</item>
</root>`;
    
    const doc = S(stml);
    const formatted = doc.format();
    
    // Extract the generated UUIDs
    const uuidRegex = /uuid="([0-9a-f-]+)"/gi;
    const matches = [...formatted.matchAll(uuidRegex)];
    
    expect(matches.length).toBe(2);
    
    // Parse the formatted doc and search by prefix
    const formattedDoc = S(formatted);
    const uuid1Prefix = matches[0]![1]!.substring(0, 4);
    const uuid2Prefix = matches[1]![1]!.substring(0, 4);
    
    expect(formattedDoc.find(`##${uuid1Prefix}`).length).toBeGreaterThanOrEqual(1);
    expect(formattedDoc.find(`##${uuid2Prefix}`).length).toBeGreaterThanOrEqual(1);
  });

  test('empty UUID prefix selector matches nothing', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000">Content</item>`;
    const doc = S(stml);
    
    expect(doc.find('##').length).toBe(0);
  });
});