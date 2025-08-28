# Label Namespaces

Label namespaces provide a powerful way to organize and group class-like labels using the `::` separator. This creates hierarchical namespaces for better organization and selector specificity.

## Basic Syntax

```stml
<element labels="ui::button">Button</element>
<element labels="ui::form::input">Input Field</element>
<element labels="state::active theme::dark">Active Dark</element>
```

## Namespace Hierarchy

Labels can have multiple levels of namespaces:

```stml
<element labels="app::ui::form::field::text">
  Deep namespace hierarchy
</element>
```

## Selector Matching

### Exact Match

Match the complete namespaced label:

```javascript
// Matches labels="ui::button"
doc.find('.ui::button');

// Matches labels="ui::form::input"
doc.find('.ui::form::input');
```

### Namespace Prefix Match

Use `::` at the end to match all labels in a namespace:

```javascript
// Matches any label starting with "ui::"
doc.find('.ui::');  
// Matches: ui::button, ui::form, ui::form::input, etc.

// Matches any label starting with "ui::form::"
doc.find('.ui::form::');
// Matches: ui::form::input, ui::form::button, ui::form::field::text
```

## Important Distinction

### Namespace Match vs Exact Match

```stml
<root>
  <item labels="ui">UI Root</item>
  <item labels="ui::button">UI Button</item>
  <item labels="ui::button::primary">Primary Button</item>
</root>
```

```javascript
// Exact match for 'ui' (no namespace)
doc.find('.ui');          // Matches only "UI Root"

// Namespace match for 'ui::'
doc.find('.ui::');        // Matches "UI Button" and "Primary Button"

// Exact match for 'ui::button'
doc.find('.ui::button');  // Matches only "UI Button"

// Namespace match for 'ui::button::'
doc.find('.ui::button::'); // Matches only "Primary Button"
```

## Multiple Namespaces

Elements can have multiple namespaced labels:

```stml
<button labels="ui::button state::hover theme::dark size::large">
  Multi-namespace button
</button>
```

```javascript
// All of these selectors match:
doc.find('.ui::button');
doc.find('.state::hover');
doc.find('.theme::dark');
doc.find('.size::large');

// Combine multiple selectors
doc.find('.ui::button.state::hover');
doc.find('.theme::dark.size::large');

// Mix namespace and exact matches
doc.find('.ui::.state::hover');  // ui:: namespace + exact state::hover
```

## Mixed Labels

Combine namespaced and regular labels:

```stml
<element labels="primary ui::button large state::active">
  Mixed labels
</element>
```

```javascript
doc.find('.primary');        // Regular label
doc.find('.ui::button');     // Namespaced label
doc.find('.large');          // Regular label
doc.find('.state::active');  // Namespaced label

// Combine them
doc.find('.primary.ui::button.large');
```

## Complex Selectors

### With Type Selectors

```stml
<button labels="ui::button">Button 1</button>
<div labels="ui::button">Not a button</div>
```

```javascript
// Type + namespace
doc.find('button.ui::button');  // Only the <button> element
doc.find('div.ui::');           // Only <div> elements in ui:: namespace
```

### Descendant Selectors

```stml
<form labels="ui::form">
  <div labels="ui::form::group">
    <input labels="ui::form::input"/>
  </div>
</form>
```

```javascript
// Find inputs within forms
doc.find('.ui::form .ui::form::input');

// Find any ui::form:: namespace within ui::
doc.find('.ui:: .ui::form::');
```

### Combining with Other Features

```javascript
// With UUID selector
doc.find('##abc.ui::button');

// With ID
doc.find('#myId.state::active');

// With attributes
doc.find('[type="text"].ui::input');
```

## Fluent API Methods

### addClass with Namespaces

```javascript
const element = doc.find('button');
element.addClass('ui::button');
element.addClass('state::active');
```

### removeClass with Namespaces

```javascript
element.removeClass('state::active');
element.removeClass('ui::button');
```

### hasClass with Namespaces

```javascript
if (element.hasClass('ui::button')) {
  // Element has the ui::button label
}

// Note: hasClass requires exact match
element.hasClass('ui::');  // false (not exact)
```

### toggleClass with Namespaces

```javascript
element.toggleClass('state::active');
element.toggleClass('theme::dark');
```

## Edge Cases

### Empty Namespace Prefix

```stml
<element labels="::button">Content</element>
```

```javascript
doc.find('.::button');  // Matches exactly "::button"
```

### Trailing Namespace

```stml
<element labels="ui::">Content</element>
```

```javascript
doc.find('.ui::');  // Matches (it's both exact and namespace match)
```

### Multiple Colons

```stml
<element labels="ui::::button">Content</element>
```

```javascript
doc.find('.ui::::button');  // Matches exactly (:::: treated literally)
```

## Use Cases

### Component Organization

```stml
<div labels="ui::card">
  <header labels="ui::card::header">Title</header>
  <div labels="ui::card::body">Content</div>
  <footer labels="ui::card::footer">Actions</footer>
</div>
```

### State Management

```stml
<button labels="ui::button state::active theme::primary">
  Active Primary Button
</button>
<button labels="ui::button state::disabled theme::secondary">
  Disabled Secondary Button
</button>
```

### Feature Flags

```stml
<div labels="feature::beta visibility::admin">
  Beta feature for admins only
</div>
```

### Responsive Design

```stml
<div labels="layout::grid breakpoint::mobile::hidden breakpoint::desktop::visible">
  Desktop-only content
</div>
```

## Best Practices

1. **Use Consistent Naming**: Establish namespace conventions (e.g., `category::subcategory::item`)
2. **Avoid Deep Nesting**: Keep hierarchies reasonable (2-3 levels typically sufficient)
3. **Semantic Namespaces**: Use meaningful namespace names that describe the grouping
4. **Document Namespaces**: Maintain a reference of your namespace structure

## Comparison with Regular Classes

| Feature | Regular Labels | Namespaced Labels |
|---------|---------------|-------------------|
| Syntax | `labels="button active"` | `labels="ui::button state::active"` |
| Selector | `.button` | `.ui::button` |
| Grouping | Flat structure | Hierarchical |
| Prefix Match | Not supported | `.ui::` matches all in namespace |
| Organization | Manual prefixing | Built-in namespace support |

## Testing

See namespace label tests:
- `tests/namespace-labels.test.ts` - Comprehensive namespace label functionality