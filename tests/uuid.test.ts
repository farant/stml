import { describe, test, expect } from 'bun:test';
import { S, generateUUID } from '../src';

describe('UUID Generation', () => {
  test('generateUUID creates valid UUID v4', () => {
    const uuid = generateUUID();
    
    // Check format: XXXXXXXX-XXXX-4XXX-YXXX-XXXXXXXXXXXX (uppercase)
    const uuidRegex = /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/;
    expect(uuid).toMatch(uuidRegex);
  });

  test('generateUUID creates unique values', () => {
    const uuids = new Set();
    for (let i = 0; i < 1000; i++) {
      uuids.add(generateUUID());
    }
    // All 1000 should be unique
    expect(uuids.size).toBe(1000);
  });
});

describe('UUID Attribute in Formatting', () => {
  test('boolean uuid attribute generates UUID when formatting', () => {
    const stml = `<element uuid>Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Should have a uuid attribute with a valid UUID value
    const uuidRegex = /uuid="[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}"/;
    expect(formatted).toMatch(uuidRegex);
  });

  test('multiple elements with uuid get different UUIDs', () => {
    const stml = `
<root>
  <item uuid/>
  <item uuid/>
  <item uuid/>
</root>`;
    
    const doc = S(stml);
    const formatted = doc.format();
    
    // Extract all UUIDs from the formatted output
    const uuidRegex = /uuid="([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})"/gi;
    const matches = [...formatted.matchAll(uuidRegex)];
    
    expect(matches.length).toBe(3);
    
    // All UUIDs should be different
    const uuids = matches.map(m => m[1]);
    const uniqueUuids = new Set(uuids);
    expect(uniqueUuids.size).toBe(3);
  });

  test('existing uuid value is uppercased', () => {
    const existingUuid = '550e8400-e29b-41d4-a716-446655440000';
    const stml = `<element uuid="${existingUuid}">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // UUID should be uppercased
    expect(formatted).toContain(`uuid="${existingUuid.toUpperCase()}"`);
  });

  test('uuid works with other attributes', () => {
    const stml = `<element id="test" uuid labels="primary">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Should have all attributes including generated UUID
    expect(formatted).toContain('id="test"');
    expect(formatted).toContain('labels="primary"');
    const uuidRegex = /uuid="[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}"/;
    expect(formatted).toMatch(uuidRegex);
  });

  test('uuid on fragment tags', () => {
    const stml = `<#section uuid>Content</#>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    const uuidRegex = /uuid="[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}"/;
    expect(formatted).toMatch(uuidRegex);
  });

  test('uuid generation in XML mode', () => {
    const stml = `<element uuid>Content</element>`;
    const doc = S(stml);
    const formatted = doc.formatXml();
    
    // Should generate UUID even in XML mode
    const uuidRegex = /uuid="[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}"/;
    expect(formatted).toMatch(uuidRegex);
  });

  test('uuid generation is consistent across multiple formats', () => {
    const stml = `<element uuid>Content</element>`;
    const doc = S(stml);
    
    const format1 = doc.format();
    const format2 = doc.format();
    
    // Each format should generate a new UUID
    const uuidRegex = /uuid="([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})"/i;
    const uuid1 = format1.match(uuidRegex)?.[1];
    const uuid2 = format2.match(uuidRegex)?.[1];
    
    expect(uuid1).toBeDefined();
    expect(uuid2).toBeDefined();
    expect(uuid1).not.toBe(uuid2); // Different UUIDs each time
  });

  test('nested elements with uuid', () => {
    const stml = `
<parent uuid>
  <child1 uuid>
    <grandchild uuid/>
  </child1>
  <child2 uuid/>
</parent>`;
    
    const doc = S(stml);
    const formatted = doc.format();
    
    // Count UUID occurrences
    const uuidRegex = /uuid="[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}"/g;
    const matches = [...formatted.matchAll(uuidRegex)];
    
    expect(matches.length).toBe(4);
  });

  test('toString preserves boolean uuid, format generates UUID', () => {
    const stml = `<element uuid>Content</element>`;
    const doc = S(stml);
    
    // toString preserves the original boolean attribute
    const str = doc.toString();
    expect(str).toContain('<element uuid>');
    
    // format generates the UUID
    const formatted = doc.format();
    const uuidRegex = /uuid="[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}"/;
    expect(formatted).toMatch(uuidRegex);
  });

  test('uuid attribute with namespace', () => {
    const stml = `<element ns:uuid="existing">Content</element>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Namespaced uuid should not be treated specially
    expect(formatted).toContain('ns:uuid="existing"');
  });
});