import { describe, test, expect } from 'bun:test';
import { S, generateNanoId } from '../src';

describe('NanoID Generation', () => {
  test('generateNanoId creates formatted ID with dashes (7-7-7)', () => {
    const nid = generateNanoId();
    // Should be in format XXXXXXX-XXXXXXX-XXXXXXX (7-7-7)
    expect(nid.length).toBe(23); // 21 chars + 2 dashes
    const formatRegex = /^[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}$/;
    expect(nid).toMatch(formatRegex);
  });

  test('generateNanoId without formatting creates 21 character ID', () => {
    const nid = generateNanoId(false);
    expect(nid.length).toBe(21);
    const validCharsRegex = /^[0-9A-NP-Z]{21}$/;
    expect(nid).toMatch(validCharsRegex);
  });

  test('generateNanoId uses only allowed characters (0-9, A-Z excluding O)', () => {
    const nid = generateNanoId(false); // Get unformatted to check characters
    // Should only contain 0-9 and A-Z, but not O
    const validCharsRegex = /^[0-9A-NP-Z]{21}$/;
    expect(nid).toMatch(validCharsRegex);
    expect(nid).not.toContain('O');
  });

  test('generateNanoId creates unique values', () => {
    const nids = new Set();
    for (let i = 0; i < 1000; i++) {
      nids.add(generateNanoId());
    }
    // All 1000 should be unique
    expect(nids.size).toBe(1000);
  });

  test('generateNanoId has no lowercase letters', () => {
    const nid = generateNanoId();
    expect(nid).not.toMatch(/[a-z]/);
  });
});

describe('NID Attribute in Formatting', () => {
  test('boolean nid attribute generates NanoID when formatting', () => {
    const stml = `<element nid>Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Should have a nid attribute with a valid formatted NanoID value (7-7-7)
    const nidRegex = /nid="[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}"/;
    expect(formatted).toMatch(nidRegex);
  });

  test('multiple elements with nid get different NanoIDs', () => {
    const stml = `
<root>
  <item nid/>
  <item nid/>
  <item nid/>
</root>`;
    
    const doc = S(stml);
    const formatted = doc.format();
    
    // Extract all NanoIDs from the formatted output (with dashes)
    const nidRegex = /nid="([0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7})"/g;
    const matches = [...formatted.matchAll(nidRegex)];
    
    expect(matches.length).toBe(3);
    
    // All NanoIDs should be different
    const nids = matches.map(m => m[1]);
    const uniqueNids = new Set(nids);
    expect(uniqueNids.size).toBe(3);
  });

  test('existing nid value with O is converted to 0 and formatted', () => {
    const existingNid = 'ABC123OXYZ456OPQR789J';  // Make it 21 chars
    const stml = `<element nid="${existingNid}">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // NID should have O replaced with 0, be uppercased, and formatted with dashes
    expect(formatted).toContain(`nid="ABC1230-XYZ4560-PQR789J"`);
  });

  test('existing nid with dashes is normalized', () => {
    const stml = `<element nid="abc-123-xyz">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Short NID should be kept as-is (not 21 chars)
    expect(formatted).toContain(`nid="ABC-123-XYZ"`);
  });

  test('existing 21-char nid without dashes gets formatted', () => {
    const stml = `<element nid="ABC123XYZ456DEF789GHI">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Should be formatted with dashes in 7-7-7 pattern
    expect(formatted).toContain(`nid="ABC123X-YZ456DE-F789GHI"`);
  });

  test('nid works with other attributes', () => {
    const stml = `<element id="test" nid labels="primary">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Should have all attributes including generated formatted NanoID
    expect(formatted).toContain('id="test"');
    expect(formatted).toContain('labels="primary"');
    const nidRegex = /nid="[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}"/;
    expect(formatted).toMatch(nidRegex);
  });

  test('nid on fragment tags', () => {
    const stml = `<#section nid>Content</#>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    const nidRegex = /nid="[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}"/;
    expect(formatted).toMatch(nidRegex);
  });

  test('nid generation in XML mode', () => {
    const stml = `<element nid>Content</element>`;
    const doc = S(stml);
    const formatted = doc.formatXml();
    
    // Should generate formatted NanoID even in XML mode
    const nidRegex = /nid="[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}"/;
    expect(formatted).toMatch(nidRegex);
  });

  test('nid generation is consistent across multiple formats', () => {
    const stml = `<element nid>Content</element>`;
    const doc = S(stml);
    
    const format1 = doc.format();
    const format2 = doc.format();
    
    // Each format should generate a new NanoID (with dashes)
    const nidRegex = /nid="([0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7})"/;
    const nid1 = format1.match(nidRegex)?.[1];
    const nid2 = format2.match(nidRegex)?.[1];
    
    expect(nid1).toBeDefined();
    expect(nid2).toBeDefined();
    expect(nid1).not.toBe(nid2); // Different NanoIDs each time
  });

  test('nested elements with nid', () => {
    const stml = `
<parent nid>
  <child1 nid>
    <grandchild nid/>
  </child1>
  <child2 nid/>
</parent>`;
    
    const doc = S(stml);
    const formatted = doc.format();
    
    // Count NanoID occurrences (with dashes)
    const nidRegex = /nid="[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}"/g;
    const matches = [...formatted.matchAll(nidRegex)];
    
    expect(matches.length).toBe(4);
  });

  test('toString preserves boolean nid, format generates NanoID', () => {
    const stml = `<element nid>Content</element>`;
    const doc = S(stml);
    
    // toString preserves the original boolean attribute
    const str = doc.toString();
    expect(str).toContain('<element nid>');
    
    // format generates the formatted NanoID
    const formatted = doc.format();
    const nidRegex = /nid="[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}"/;
    expect(formatted).toMatch(nidRegex);
  });

  test('nid attribute with namespace not treated specially', () => {
    const stml = `<element ns:nid="existing">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Namespaced nid should not be treated specially
    expect(formatted).toContain('ns:nid="existing"');
  });

  test('mixed uuid and nid attributes', () => {
    const stml = `
<root>
  <item uuid nid>Item 1</item>
  <item uuid="550e8400-e29b-41d4-a716-446655440000">Item 2</item>
  <item nid="ABC123XYZ">Item 3</item>
</root>`;
    
    const doc = S(stml);
    const formatted = doc.format();
    
    // Check item 1 has both generated
    const item1Match = formatted.match(/<item[^>]*>Item 1/);
    expect(item1Match).toBeTruthy();
    expect(item1Match![0]).toMatch(/uuid="[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}"/);
    expect(item1Match![0]).toMatch(/nid="[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}-[0-9A-NP-Z]{7}"/);
    
    // Check item 2 has uppercased UUID
    expect(formatted).toContain('uuid="550E8400-E29B-41D4-A716-446655440000"');
    
    // Check item 3 has uppercased NID (not 21 chars so no formatting)
    expect(formatted).toContain('nid="ABC123XYZ"');
  });
});

describe('NanoID Selector Support', () => {
  test('## selector matches nid attribute', () => {
    const stml = `
<root>
  <item nid="ABC123X-YZ45678-9012345">Item 1</item>
  <item nid="DEF456X-YZ78901-2345678">Item 2</item>
  <item uuid="550e8400-e29b-41d4-a716-446655440000">Item 3</item>
</root>`;
    
    const doc = S(stml);
    
    // Should match by NID prefix
    expect(doc.find('##ABC').length).toBe(1);
    expect(doc.find('##ABC').text()).toBe('Item 1');
    
    expect(doc.find('##DEF').length).toBe(1);
    expect(doc.find('##DEF').text()).toBe('Item 2');
    
    // Should still match UUID
    expect(doc.find('##550e8').length).toBe(1);
    expect(doc.find('##550e8').text()).toBe('Item 3');
  });

  test('## selector ignores dashes in NID', () => {
    const stml = `
<root>
  <item nid="ABC123X-YZ45678-9012345">Item 1</item>
  <item nid="DEF456XYZ789012345678">Item 2</item>
</root>`;
    
    const doc = S(stml);
    
    // Should match with or without dashes in selector
    expect(doc.find('##ABC123X').length).toBe(1);
    expect(doc.find('##ABC-123X').length).toBe(1);
    expect(doc.find('##ABC123XYZ').length).toBe(1);
    expect(doc.find('##ABC123X-YZ').length).toBe(1);
    
    // Should match unformatted NID too
    expect(doc.find('##DEF456').length).toBe(1);
    expect(doc.find('##DEF-456').length).toBe(1);
  });

  test('## selector treats O and 0 as interchangeable', () => {
    const stml = `
<root>
  <item nid="ABC0123XYZ">Item with 0</item>
  <item nid="DEFO456XYZ">Item with O</item>
</root>`;
    
    const doc = S(stml);
    
    // Should match with 0 in selector even if NID has O
    expect(doc.find('##ABC0').length).toBe(1);
    expect(doc.find('##ABCO').length).toBe(1); // O in selector matches 0 in NID
    
    // And vice versa - O in NID, 0 in selector
    expect(doc.find('##DEF0').length).toBe(1); // 0 in selector matches O in NID
    expect(doc.find('##DEFO').length).toBe(1); // O in selector matches O in NID
  });

  test('## selector is case-insensitive for NID', () => {
    const stml = `<item nid="ABC123XYZ456789012345">Content</item>`;
    const doc = S(stml);
    
    expect(doc.find('##abc').length).toBe(1);
    expect(doc.find('##ABC').length).toBe(1);
    expect(doc.find('##aBc').length).toBe(1);
  });

  test('element can have both uuid and nid, ## matches either', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000" nid="ABC123XYZ456789012345">Content</item>`;
    const doc = S(stml);
    
    // Should match by UUID prefix
    expect(doc.find('##550e8').length).toBe(1);
    
    // Should also match by NID prefix
    expect(doc.find('##ABC').length).toBe(1);
  });

  test('empty ## selector returns no matches', () => {
    const stml = `
<root>
  <item nid="ABC123XYZ456789012345">Item 1</item>
  <item uuid="550e8400-e29b-41d4-a716-446655440000">Item 2</item>
</root>`;
    
    const doc = S(stml);
    expect(doc.find('##').length).toBe(0);
    expect(doc.find('## ').length).toBe(0);
  });

  test('## selector can be combined with other selectors', () => {
    const stml = `
<root>
  <item nid="ABC123XYZ456789012345" labels="primary">Primary Item</item>
  <item nid="DEF456XYZ789012345678">Regular Item</item>
  <span nid="ABC999XYZ456789012345">Span with ABC</span>
</root>`;
    
    const doc = S(stml);
    
    // Type selector with NID prefix
    expect(doc.find('item##ABC').length).toBe(1);
    expect(doc.find('item##ABC').text()).toBe('Primary Item');
    
    // NID prefix with class selector
    expect(doc.find('##ABC.primary').length).toBe(1);
    expect(doc.find('##ABC.primary').text()).toBe('Primary Item');
    
    // Should not match span even though it has ABC prefix
    expect(doc.find('item##ABC9').length).toBe(0);
    expect(doc.find('span##ABC9').length).toBe(1);
  });
});