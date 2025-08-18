# STML Specification

## Overview

STML (Structured Text Markup Language) is a markup language that extends XML with modern features and a developer-friendly API. While maintaining XML compatibility, STML adds conventions and features that make it more suitable for contemporary development.

## Key Differences from XML

### No Character Entities

STML does not use or support character entities like `&lt;`, `&gt;`, `&amp;`, etc. Instead:
- Use raw content tags (`!` suffix) for literal special characters
- Use fragments and transclusion for reusable special characters
- This simplifies parsing and avoids entity escaping issues

```stml
<!-- Instead of entities -->
<code!>if (x < 10 && y > 5) { }</code>

<!-- For inline special characters, use fragments -->
<#lt><char!><</char></#lt>
<p>Compare x <<#lt>> y</p>
```

### 1. Boolean Attributes

STML supports boolean attributes that don't require explicit values. When an attribute appears without a value, it's automatically treated as `true`.

```stml
<button disabled>Click me</button>
<input type="checkbox" checked readonly/>
<metadata private encrypted>Sensitive data</metadata>
```

### 2. Raw Content Tags (! Suffix)

Tags with a `!` suffix treat their content as raw text, preserving all special characters without parsing nested tags. This replaces the need for CDATA sections and character entities.

```stml
<code!>
  const Component = () => {
    return <div className="example">
      {items.map(item => <Item key={item.id} />)}
    </div>;
  };
</code>

<script!>
  if (x < 10 && y > 5) {
    console.log("Values in range");
  }
</script>
```

#### Raw Tag Forward Capture

Raw tags can use forward capture operators to capture a specific number of lines as literal text:

```stml
<code! (>const x = 5;  // Captures rest of current line
const y = 10;         // This is not captured

<code! ((>function test() {  // Captures current line
  return true;               // Plus one more line
}                           // This is not captured
```

##### Smart Line Capture with Dedenting

When the raw capture tag is followed only by whitespace or a newline, it skips that line and captures the next N lines with automatic dedenting:

```stml
<code! (((>
  function test() {
    return true;
  }
// Captures 3 lines and dedents them:
// "function test() {"
// "  return true;"
// "}"

<code! ((>
    if (condition) {
      doSomething();
    }
// Captures 2 lines with dedenting, preserving relative indentation
```

This is useful for embedding code snippets in templates where the code is indented for readability but should be captured without the template's indentation.

### 3. Smart Whitespace Trimming

STML automatically normalizes indentation in multiline text content, removing unnecessary leading spaces while preserving relative indentation.

```stml
<description>
    This text is indented in the source
    but will be dedented to the minimal
    indentation level when parsed.
    
    Relative indentation is preserved:
      - This line stays indented
      - As does this one
</description>
```

### 4. Fragment Tags

Fragment tags provide a way to group content without semantic meaning, similar to React Fragments or Vue's `<template>` tags. They use the `#` symbol as their identifier.

#### Anonymous Fragments
```stml
<#>
  <item>First</item>
  <item>Second</item>
</#>
```

#### Named Fragments
Fragments can have an ID for identification:
```stml
<#header-section>
  <h1>Title</h1>
  <nav>Menu</nav>
</#>

<#content-wrapper labels="main container">
  <article>Content goes here</article>
</#>
```

Features:
- Anonymous fragments: `<#>...</#>` or self-closing `<#/>`
- Named fragments: `<#identifier>...</#>` or `<#identifier/>`
- Support all standard attributes including `labels`
- Can be nested within other elements or fragments
- Useful for grouping without adding wrapper elements

### 5. Labels Attribute with Namespace Support

STML introduces the `labels` attribute as a first-class citizen for classification, similar to HTML's `class` attribute, with added namespace support using `::`.

```stml
<element labels="primary important featured">Content</element>
<element labels="ui::button state::active">Namespaced labels</element>
<element labels="ui::form::input validation::error">Nested namespaces</element>
```

Features:
- Space-separated values for multiple labels
- Namespace support with `::` separator (e.g., `ui::button`, `theme::dark`)
- Nested namespaces allowed (e.g., `ui::form::input`)
- CSS selector `.label` syntax is supported for all labels
- Namespace selectors: `.ui::` matches all labels in `ui` namespace
- Works alongside traditional `class` attribute for compatibility

#### Namespace Selectors

```javascript
// Exact match
S(doc).find('.ui::button');        // Matches labels="ui::button"

// Namespace match (note the trailing ::)
S(doc).find('.ui::');              // Matches all in ui namespace
S(doc).find('.ui::form::');        // Matches all in ui::form namespace

// Combining namespaces
S(doc).find('.ui::button.state::active'); // Multiple namespace conditions

// Mixed with regular labels
S(doc).find('.primary.ui::button'); // Regular and namespaced labels
```

### 6. UUID and NanoID Attribute Auto-Generation

The `uuid` and `nid` attributes have special behavior when used as boolean attributes during formatting:

#### UUID Generation
```stml
<!-- Input STML -->
<item uuid>Content</item>
<item uuid>Another item</item>
<item uuid="abc12345-0000-0000-0000-000000000000">Existing</item>

<!-- After formatting -->
<item uuid="550E8400-E29B-41D4-A716-446655440000">Content</item>
<item uuid="6BA7B810-9DAD-11D1-80B4-00C04FD430C8">Another item</item>
<item uuid="ABC12345-0000-0000-0000-000000000000">Existing</item>
```

- Boolean `uuid` attributes (no value) generate UUID v4 on format
- All UUIDs are automatically uppercased during formatting
- Each format operation generates new UUIDs for boolean attributes

#### NanoID Generation

```stml
<!-- Input STML -->
<item nid>Content</item>
<item nid>Another item</item>
<item nid="abc123xyz456def789ghi">Existing 21-char</item>
<item nid="custom-id">Existing custom</item>

<!-- After formatting -->
<item nid="K8N3P5X-7Y9A2B4-C6D8E1F">Content</item>
<item nid="M2Q4S6U-8V1W3X5-Y7Z9B2D">Another item</item>
<item nid="ABC123X-YZ456DE-F789GHI">Existing 21-char</item>
<item nid="CUSTOM-ID">Existing custom</item>
```

- Boolean `nid` attributes (no value) generate 21-character NanoID on format
- Uses alphabet: 0-9 and A-Z (excluding 'O' to avoid confusion with '0')
- Formatted with dashes in 7-7-7 pattern for readability
- Dashes are optional and ignored during matching (visual formatting only)
- All NanoIDs are automatically uppercased during formatting
- Any 'O' in existing values is converted to '0' for consistency
- 21-character values are automatically formatted with dashes
- Each format operation generates new NanoIDs for boolean attributes

Both work on any element including fragments

### 7. Capture Operators

STML introduces capture operators that allow elements to restructure the document tree by "capturing" their siblings during parsing. This enables more flexible and expressive document structures.

#### Forward Capture (`<tag (>`)

Forward capture allows an element to capture the next N siblings as its children:

```stml
<!-- Single forward capture -->
<div (>This text becomes a child of div

<!-- Result in tree structure: -->
<div>This text becomes a child of div</div>

<!-- Multiple forward captures -->
<ul (((>
  <li>Item 1</li>
  <li>Item 2</li>
  <li>Item 3</li>
<p>This is not captured</p>

<!-- Result: ul contains all three li elements as children -->
```

Features:
- `(` captures one sibling
- `((` captures two siblings
- `(((` captures three siblings, and so on
- Comments are transparent and don't count as siblings
- Capture happens during parsing, restructuring the tree

#### Backward Capture (`<) tag>`)

Backward capture allows an element to capture the previous N siblings as its children:

```stml
<h1>Title</h1>
<p>Description</p>
<) section>

<!-- Result: section contains h1 and p as children -->
<section>
  <h1>Title</h1>
  <p>Description</p>
</section>

<!-- Multiple backward captures -->
Item 1
Item 2
Item 3
<))) ul>

<!-- Result: ul captures all three text nodes -->
```

Features:
- `)` captures one previous sibling
- `))` captures two previous siblings
- `)))` captures three previous siblings, and so on
- Maintains document order (captured elements stay in original order)

#### Sandwich Capture (`<= tag =>`)

Sandwich capture allows an element to capture both the previous and next sibling:

```stml
<header>Top</header>
<= wrapper =>
<footer>Bottom</footer>

<!-- Result: wrapper contains both header and footer -->
<wrapper>
  <header>Top</header>
  <footer>Bottom</footer>
</wrapper>

<!-- Multiple sandwich elements -->
<a>1</a>
<= w1 =>
<= w2 =>
<b>2</b>

<!-- Result: w1 captures a and w2, w2 captures nothing, b remains separate -->
```

Features:
- Captures exactly one previous and one next non-comment sibling
- Useful for wrapping existing content without restructuring source

#### Processing Rules

1. **Left-to-right evaluation**: Operators are processed in document order
2. **Comments are transparent**: Comments don't count as siblings for capture
3. **Nested captures**: When captured elements contain capture operators, those nested operators may not execute (depending on context)
4. **Tree structure**: Captures modify the actual tree structure, not just presentation

#### Use Cases

Capture operators are useful for:
- Creating wrapper elements without nesting in source
- Building lists from flat structures
- Grouping related elements dynamically
- Template-like structures where parent-child relationships are implicit

### 8. Transclusion Tags

Transclusion tags allow you to include content from other parts of the document using CSS selectors:

```stml
<!-- Basic transclusion -->
<<#header>>     <!-- Include element with id="header" -->
<<.sidebar>>    <!-- Include elements with labels="sidebar" -->
<<nav>>         <!-- Include all nav elements -->

<!-- Complex selectors -->
<<article .featured>>           <!-- Featured articles -->
<<.news[date="2024-01-15"]>>   <!-- Specific news items -->
<<##abc123>>                    <!-- By UUID/NanoID prefix -->
```

Features:
- Uses full CSS selector syntax
- Can transclude single or multiple elements
- Transclusions are references, not copies (changes to source affect transclusion)
- Useful for content reuse and dynamic document assembly
- Self-closing tags: `<<selector>>`

### 9. CSS Selectors

Full CSS selector support optimized for tree structures:

```javascript
S(doc).find('section > book[isbn^="978"] .classic:first-child')
```

Supported selectors:
- Type selectors: `book`
- ID selectors: `#myId`
- Class selectors: `.myLabel` (matches `labels` and `class` attributes)
  - Namespace selectors: `.ui::` (matches all labels in namespace)
  - Exact namespace labels: `.ui::button` (exact match)
- UUID prefix selectors: `##550e8` (Git-style hash matching)
- Attribute selectors: `[attr="value"]`, `[attr^="prefix"]`, etc.
- Pseudo-classes: `:first-child`, `:last-child`, `:nth-child()`, `:empty`, `:root`, `:not()`
- Combinators: descendant (` `), child (`>`), adjacent sibling (`+`), general sibling (`~`)

#### UUID/NanoID Prefix Selector

The `##` selector matches elements by UUID or NanoID prefix, similar to Git commit hashes:

```javascript
// Match by short UUID prefix
S(doc).find('##550e8');  // Matches uuid="550e8400-e29b-41d4-a716-446655440000"

// Match by NanoID prefix
S(doc).find('##K8N3P');  // Matches nid="K8N3P5X-7Y9A2B4-C6D8E1F"

// Dashes are ignored in both UUID and NanoID matching
S(doc).find('##550e-8400');  // Matches UUID
S(doc).find('##K8N-3P5');   // Matches NanoID with or without dashes

// O and 0 are interchangeable in matching
S(doc).find('##ABC0');  // Matches nid="ABC0123..." or nid="ABCO123..."

// Combine with other selectors
S(doc).find('item##abc');     // Item elements with UUID/NID starting with 'abc'
S(doc).find('##def.primary');  // Primary class with UUID/NID starting with 'def'

// Use in transclusion
'<<##abc12>>'  // Transclude element with UUID/NID starting with 'abc12'
```

Features:
- Matches both `uuid` and `nid` attributes
- Case-insensitive matching
- Ignores dashes in both UUIDs and NanoIDs
- Treats 'O' and '0' as interchangeable for NanoID compatibility

### 10. Fluent API

STML provides a jQuery-like fluent API for intuitive manipulation:

```javascript
const doc = S(stmlString);

doc.find('book')
   .filter('.classic')
   .addClass('featured')
   .attr('reviewed', 'true')
   .append('<rating>5</rating>');
```

### 11. Enhanced Manipulation

Built-in methods for common operations:

- **Traversal**: `find()`, `filter()`, `parent()`, `children()`, `siblings()`, `next()`, `prev()`
- **Manipulation**: `append()`, `prepend()`, `remove()`, `empty()`, `replaceWith()`, `clone()`
- **Attributes**: `attr()`, `removeAttr()`, `hasAttr()`
- **Classes**: `addClass()`, `removeClass()`, `toggleClass()`, `hasClass()`
- **Content**: `text()`, `toString()`

## Compatibility

### XML Compatibility

STML maintains most XML compatibility:
- Most valid XML is valid STML (except CDATA sections)
- STML documents can be processed by XML parsers (if they don't use STML-specific features)
- XML features supported: namespaces, processing instructions, DOCTYPE, comments
- CDATA sections are replaced by the cleaner `!` suffix syntax for raw content

### Progressive Enhancement

STML features are additive:
- The `labels` attribute is just another attribute to XML parsers
- The fluent API is optional - traditional DOM methods work
- CSS selectors degrade gracefully to standard traversal

## Use Cases

STML is ideal for:

1. **Configuration Files**: More expressive than JSON, simpler than XML
2. **Data Exchange**: XML compatibility with modern conveniences
3. **Document Markup**: Rich semantic markup with easy querying
4. **Template Systems**: Intuitive manipulation and traversal
5. **API Responses**: Structured data with built-in query capabilities

## Examples

### Configuration File

```stml
<config labels="production database">
  <connection labels="primary mysql">
    <host>db.example.com</host>
    <port>3306</port>
    <credentials labels="encrypted">
      <username>app_user</username>
      <password>{{vault:db-password}}</password>
    </credentials>
  </connection>
  
  <cache labels="redis distributed">
    <nodes>
      <node labels="master">redis1.example.com</node>
      <node labels="replica">redis2.example.com</node>
    </nodes>
  </cache>
</config>
```

### Query Examples

```javascript
// Find primary connection
const primary = S(config).find('.primary');

// Get all encrypted fields
const encrypted = S(config).find('.encrypted');

// Find Redis nodes
const redisNodes = S(config).find('.redis node');

// Check if production config
const isProd = S(config).root().hasClass('production');
```

## API Reference

See the main README for detailed API documentation.

## Future Enhancements

Potential future additions to STML:

1. **Schema validation** with TypeScript integration
2. **XPath support** alongside CSS selectors  
3. **Streaming parser** for large documents
4. **Binary encoding** for efficient storage
5. **Reactive bindings** for UI frameworks

## Contributing

STML is an evolving specification. Contributions and suggestions are welcome!
