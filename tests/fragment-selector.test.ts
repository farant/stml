import { describe, test, expect } from 'bun:test';
import { S } from '../src';

describe('Fragment Selector Issues', () => {
  test('should find fragments with :is(fragment) selector', () => {
    const stml = `
      <doc>
        <#>Anonymous fragment</#>
        <#named>Named fragment</#>
        <regular>Regular element</regular>
      </doc>
    `;
    
    const doc = S(stml);
    
    // These should work
    const allElements = doc.find('*');
    expect(allElements.length).toBeGreaterThan(0);
    
    // This is currently failing
    const fragments = doc.find(':is(fragment)');
    expect(fragments.length).toBe(2); // Should find both fragments
  });
  
  
  test('should count raw content tags correctly', () => {
    const stml = `
      <doc>
        <code!>raw content</code>
        <script!>more raw</script>
        <normal>regular content</normal>
      </doc>
    `;
    
    const doc = S(stml);
    
    // Find all elements
    const allElements = doc.find('*');
    
    // Check which ones have raw content using the new API
    const rawElements = allElements.filter(el => {
      const stmlEl = S(el);
      return stmlEl.isRawContent === true;
    });
    
    expect(rawElements.length).toBe(2); // code and script
  });
});
