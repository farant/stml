import { describe, test, expect } from 'bun:test';
import { S } from '../src';

describe('Namespace Labels', () => {
  describe('Basic namespace labels', () => {
    test('single namespace label', () => {
      const stml = `<element labels="ui::button">Content</element>`;
      const doc = S(stml);
      
      // Exact match
      expect(doc.find('.ui::button').length).toBe(1);
      
      // Namespace match
      expect(doc.find('.ui::').length).toBe(1);
    });

    test('nested namespace label', () => {
      const stml = `<element labels="ui::form::input">Content</element>`;
      const doc = S(stml);
      
      // Exact match
      expect(doc.find('.ui::form::input').length).toBe(1);
      
      // Parent namespace matches
      expect(doc.find('.ui::').length).toBe(1);
      expect(doc.find('.ui::form::').length).toBe(1);
    });

    test('multiple labels with namespaces', () => {
      const stml = `<element labels="ui::button state::active theme::dark">Content</element>`;
      const doc = S(stml);
      
      expect(doc.find('.ui::button').length).toBe(1);
      expect(doc.find('.state::active').length).toBe(1);
      expect(doc.find('.theme::dark').length).toBe(1);
      
      // Namespace matches
      expect(doc.find('.ui::').length).toBe(1);
      expect(doc.find('.state::').length).toBe(1);
      expect(doc.find('.theme::').length).toBe(1);
    });

    test('mixed namespaced and regular labels', () => {
      const stml = `<element labels="primary ui::button large">Content</element>`;
      const doc = S(stml);
      
      expect(doc.find('.primary').length).toBe(1);
      expect(doc.find('.ui::button').length).toBe(1);
      expect(doc.find('.large').length).toBe(1);
      expect(doc.find('.ui::').length).toBe(1);
    });
  });

  describe('Namespace selector matching', () => {
    test('namespace selector matches all items in namespace', () => {
      const stml = `
<root>
  <item labels="ui::button">Button</item>
  <item labels="ui::input">Input</item>
  <item labels="ui::form::field">Field</item>
  <item labels="data::table">Table</item>
</root>`;
      
      const doc = S(stml);
      
      // All ui:: namespace items
      const uiItems = doc.find('.ui::');
      expect(uiItems.length).toBe(3);
      
      // Only data:: namespace items
      const dataItems = doc.find('.data::');
      expect(dataItems.length).toBe(1);
    });

    test('nested namespace selector', () => {
      const stml = `
<root>
  <item labels="ui::form::input">Input</item>
  <item labels="ui::form::button">Button</item>
  <item labels="ui::form::field::text">Text Field</item>
  <item labels="ui::dialog">Dialog</item>
</root>`;
      
      const doc = S(stml);
      
      // All ui::form:: namespace items (including nested)
      const formItems = doc.find('.ui::form::');
      expect(formItems.length).toBe(3);
      
      // All ui:: namespace items
      const uiItems = doc.find('.ui::');
      expect(uiItems.length).toBe(4);
    });

    test('exact match vs namespace match', () => {
      const stml = `
<root>
  <item labels="ui">UI Root</item>
  <item labels="ui::button">Button</item>
  <item labels="ui::button::primary">Primary Button</item>
</root>`;
      
      const doc = S(stml);
      
      // Exact match for 'ui' (no namespace)
      expect(doc.find('.ui').length).toBe(1);
      expect(doc.find('.ui').text()).toBe('UI Root');
      
      // Namespace match for 'ui::'
      expect(doc.find('.ui::').length).toBe(2);
      
      // Exact match for 'ui::button'
      expect(doc.find('.ui::button').length).toBe(1);
      expect(doc.find('.ui::button').text()).toBe('Button');
      
      // Namespace match for 'ui::button::'
      expect(doc.find('.ui::button::').length).toBe(1);
      expect(doc.find('.ui::button::').text()).toBe('Primary Button');
    });
  });

  describe('Complex selectors with namespaces', () => {
    test('combining namespace selectors', () => {
      const stml = `
<root>
  <item labels="ui::button state::active">Active Button</item>
  <item labels="ui::button state::disabled">Disabled Button</item>
  <item labels="ui::input state::active">Active Input</item>
</root>`;
      
      const doc = S(stml);
      
      // Combine namespace and exact selectors
      expect(doc.find('.ui::button.state::active').length).toBe(1);
      expect(doc.find('.ui::button.state::active').text()).toBe('Active Button');
      
      // Combine two namespace selectors
      expect(doc.find('.ui::.state::').length).toBe(3);
      
      // Namespace with exact match
      expect(doc.find('.ui::.state::active').length).toBe(2);
    });

    test('namespace with other selector types', () => {
      const stml = `
<root>
  <button labels="ui::button">Button 1</button>
  <button labels="ui::button primary">Button 2</button>
  <input labels="ui::input"/>
</root>`;
      
      const doc = S(stml);
      
      // Tag + namespace
      expect(doc.find('button.ui::').length).toBe(2);
      expect(doc.find('button.ui::button').length).toBe(2);
      
      // Tag + namespace + regular class
      expect(doc.find('button.ui::button.primary').length).toBe(1);
    });

    test('descendant selectors with namespaces', () => {
      const stml = `
<form labels="ui::form">
  <div labels="ui::form::group">
    <input labels="ui::form::input"/>
  </div>
</form>`;
      
      const doc = S(stml);
      
      // Descendant with namespace
      expect(doc.find('.ui::form .ui::form::input').length).toBe(1);
      
      // Namespace prefix in descendant
      expect(doc.find('.ui:: .ui::form::').length).toBe(2);
    });
  });

  describe('Edge cases', () => {
    test('empty namespace prefix', () => {
      const stml = `<element labels="::button">Content</element>`;
      const doc = S(stml);
      
      // Should match exactly
      expect(doc.find('.::button').length).toBe(1);
    });

    test('trailing :: without label', () => {
      const stml = `<element labels="ui::">Content</element>`;
      const doc = S(stml);
      
      // Should match exactly
      expect(doc.find('.ui::').length).toBe(1);
    });

    test('multiple :: in sequence', () => {
      const stml = `<element labels="ui::::button">Content</element>`;
      const doc = S(stml);
      
      // Should match exactly (:::: is treated literally)
      expect(doc.find('.ui::::button').length).toBe(1);
    });

    test('namespace in class attribute (XML compatibility)', () => {
      const stml = `<element class="ui::button">Content</element>`;
      const doc = S(stml);
      
      expect(doc.find('.ui::button').length).toBe(1);
      expect(doc.find('.ui::').length).toBe(1);
    });
  });

  describe('Fluent API with namespaces', () => {
    test('addClass with namespace', () => {
      const stml = `<element>Content</element>`;
      const doc = S(stml);
      
      doc.find('element').addClass('ui::button');
      expect(doc.find('.ui::button').length).toBe(1);
      expect(doc.find('.ui::').length).toBe(1);
    });

    test('removeClass with namespace', () => {
      const stml = `<element labels="ui::button state::active">Content</element>`;
      const doc = S(stml);
      
      doc.find('element').removeClass('state::active');
      expect(doc.find('.state::active').length).toBe(0);
      expect(doc.find('.ui::button').length).toBe(1);
    });

    test('hasClass with namespace', () => {
      const stml = `<element labels="ui::button">Content</element>`;
      const doc = S(stml);
      
      const el = doc.find('element');
      expect(el.hasClass('ui::button')).toBe(true);
      expect(el.hasClass('ui::input')).toBe(false);
    });

    test('toggleClass with namespace', () => {
      const stml = `<element labels="ui::button">Content</element>`;
      const doc = S(stml);
      
      const el = doc.find('element');
      el.toggleClass('state::active');
      expect(el.hasClass('state::active')).toBe(true);
      
      el.toggleClass('state::active');
      expect(el.hasClass('state::active')).toBe(false);
    });
  });
});