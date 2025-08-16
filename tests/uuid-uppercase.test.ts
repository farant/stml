import { describe, test, expect } from 'bun:test';
import { S, generateUUID } from '../src';

describe('UUID Uppercase Formatting', () => {
  test('generateUUID returns uppercase UUID', () => {
    const uuid = generateUUID();
    
    // Check format is uppercase
    const uuidRegex = /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/;
    expect(uuid).toMatch(uuidRegex);
    
    // Verify no lowercase letters
    expect(uuid).not.toMatch(/[a-z]/);
  });

  test('format converts lowercase UUID to uppercase', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000">Content</item>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    expect(formatted).toContain('uuid="550E8400-E29B-41D4-A716-446655440000"');
    expect(formatted).not.toContain('uuid="550e8400-e29b-41d4-a716-446655440000"');
  });

  test('format converts mixed case UUID to uppercase', () => {
    const stml = `<item uuid="AbCdEf00-1234-5678-90AB-cdef12345678">Content</item>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    expect(formatted).toContain('uuid="ABCDEF00-1234-5678-90AB-CDEF12345678"');
  });

  test('boolean uuid generates uppercase UUID', () => {
    const stml = `<item uuid>Content</item>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Extract the UUID
    const uuidMatch = formatted.match(/uuid="([^"]+)"/);
    expect(uuidMatch).toBeTruthy();
    
    const uuid = uuidMatch![1]!;
    // Check it's all uppercase
    expect(uuid).not.toMatch(/[a-z]/);
    expect(uuid).toMatch(/^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/);
  });

  test('multiple UUIDs all converted to uppercase', () => {
    const stml = `
<root>
  <item uuid="abc12345-0000-0000-0000-000000000000">Item 1</item>
  <item uuid="def67890-1111-1111-1111-111111111111">Item 2</item>
  <item uuid>Item 3</item>
</root>`;
    
    const doc = S(stml);
    const formatted = doc.format();
    
    expect(formatted).toContain('uuid="ABC12345-0000-0000-0000-000000000000"');
    expect(formatted).toContain('uuid="DEF67890-1111-1111-1111-111111111111"');
    
    // Check the generated one is uppercase too
    const generatedMatch = formatted.match(/Item 3.*?uuid="([^"]+)"/s);
    if (generatedMatch) {
      expect(generatedMatch[1]).not.toMatch(/[a-z]/);
    }
  });

  test('formatXml also uppercases UUIDs', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000">Content</item>`;
    const doc = S(stml);
    const formatted = doc.formatXml();
    
    expect(formatted).toContain('uuid="550E8400-E29B-41D4-A716-446655440000"');
  });

  test('UUID selector still works with uppercase UUIDs', () => {
    const stml = `<item uuid="550e8400-e29b-41d4-a716-446655440000">Content</item>`;
    const doc = S(stml);
    
    // Original lowercase UUID in document
    expect(doc.find('##550e8').length).toBe(1);
    expect(doc.find('##550E8').length).toBe(1);
    
    // After formatting, selector should still work
    const formatted = doc.format();
    const formattedDoc = S(formatted);
    
    expect(formattedDoc.find('##550e8').length).toBe(1);
    expect(formattedDoc.find('##550E8').length).toBe(1);
  });

  test('preserves UUID format (dashes in correct positions)', () => {
    const stml = `<item uuid="abcdef00-1234-5678-90ab-cdef12345678">Content</item>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Should preserve dash positions
    expect(formatted).toMatch(/uuid="[A-F0-9]{8}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{12}"/);
  });

  test('handles invalid UUID format gracefully', () => {
    const stml = `<item uuid="not-a-valid-uuid">Content</item>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Should still uppercase it even if not valid UUID format
    expect(formatted).toContain('uuid="NOT-A-VALID-UUID"');
  });

  test('namespace uuid attributes not affected', () => {
    const stml = `<item ns:uuid="should-not-change">Content</item>`;
    const doc = S(stml);
    const formatted = doc.format();
    
    // Namespaced uuid should not be uppercased
    expect(formatted).toContain('ns:uuid="should-not-change"');
  });
});