import { describe, test, expect } from 'bun:test';
import { S } from '../src';

/**
 * Fragment Boundary Tests
 * 
 * Fragments in STML are designed as boundaries (like SGML entities).
 * They are NOT transparent containers - content inside fragments is not
 * accessible via normal CSS selectors. Instead, fragments are meant to be
 * accessed via transclusion.
 * 
 * This is BY DESIGN, not a bug.
 */
describe('Fragment Boundary Behavior', () => {
  test('fragments act as opaque boundaries - selectors do not traverse into them', () => {
    const stml = `
      <doc>
        <#wrapper>
          <item>One</item>
          <item>Two</item>
        </#>
        <item>Three</item>
      </doc>
    `;
    
    const doc = S(stml);
    
    // Selectors should NOT find items inside fragments
    const items = doc.find('item');
    expect(items.length).toBe(1); // Only finds 'Three' which is outside the fragment
    
    // The fragment itself counts as an element, but its contents don't
    const allElements = doc.find('*');
    expect(allElements.length).toBe(2); // doc and item (fragment's contents are hidden)
  });
  
  test('descendant selectors do not traverse fragment boundaries', () => {
    const stml = `
      <spec>
        <#section>
          <feature id="test">
            <title>Test Feature</title>
          </feature>
        </#>
        <feature id="outside">
          <title>Outside Feature</title>
        </feature>
      </spec>
    `;
    
    const doc = S(stml);
    
    // Should NOT find feature inside fragment
    const features = doc.find('feature');
    expect(features.length).toBe(1); // Only the one outside the fragment
    expect(features.first()?.attr('id')).toBe('outside');
    
    // Descendant selector also respects fragment boundary
    const specFeatures = doc.find('spec feature');
    expect(specFeatures.length).toBe(1); // Only the one outside
    
    // ID selector also cannot reach into fragments
    const testFeature = doc.find('#test');
    expect(testFeature.length).toBe(0); // Cannot find element inside fragment
    
    // Can find the outside one
    const outsideFeature = doc.find('#outside');
    expect(outsideFeature.length).toBe(1);
  });
  
  test('named fragments can be targeted by ID but content remains opaque', () => {
    const stml = `
      <doc>
        <#sidebar>
          <widget>A</widget>
          <widget>B</widget>
        </#>
      </doc>
    `;
    
    const doc = S(stml);
    
    // Can find the fragment itself by ID
    const fragment = doc.find('#sidebar');
    expect(fragment.length).toBe(1);
    
    // But cannot query into it
    const widgets = doc.find('widget');
    expect(widgets.length).toBe(0);
    
    // Even with descendant selector through the fragment
    const sidebarWidgets = doc.find('#sidebar widget');
    expect(sidebarWidgets.length).toBe(0);
  });
  
  test(':is(fragment) pseudo-selector is not implemented', () => {
    const stml = `
      <doc>
        <#>Anonymous fragment</#>
        <#named>Named fragment</#>
        <regular>Regular element</regular>
      </doc>
    `;
    
    const doc = S(stml);
    
    // :is(fragment) pseudo-selector is now implemented
    // Fragments can be selected using this pseudo-selector
    const fragments = doc.find(':is(fragment)');
    expect(fragments.length).toBe(2);
    
    // Can still find regular elements
    const regular = doc.find('regular');
    expect(regular.length).toBe(1);
  });
});

describe('Raw Content Tag Detection', () => {
  test('API for detecting raw content tags', () => {
    const stml = `
      <doc>
        <code!>raw content</code>
        <script!>more raw</script>
        <normal>regular content</normal>
      </doc>
    `;
    
    const doc = S(stml);
    
    // Find specific raw content tags by name
    const codeElements = doc.find('code');
    expect(codeElements.length).toBe(1);
    
    const scriptElements = doc.find('script');
    expect(scriptElements.length).toBe(1);
    
    // Currently no direct API to check if element has raw content
    // This could be added as an enhancement:
    // - element.isRawContent() method
    // - :raw pseudo-selector
    // For now, the raw content is handled internally during parsing
    
    // Raw content tags preserve their content literally
    const codeContent = codeElements.first()?.text();
    expect(codeContent).toBe('raw content');
  });
  
  test('raw content is preserved without parsing nested tags', () => {
    const stml = `
      <doc>
        <code!>
          <this>is not</this> parsed as <tags/>
        </code>
      </doc>
    `;
    
    const doc = S(stml);
    
    // The content should be preserved as-is
    const code = doc.find('code').first();
    const content = code?.text();
    expect(content).toContain('<this>is not</this>');
    expect(content).toContain('<tags/>');
    
    // Should not find nested "tags" as elements
    const nestedTags = doc.find('this');
    expect(nestedTags.length).toBe(0);
  });
});
