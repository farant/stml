# Capture Operators

Capture operators allow elements to restructure the document tree by "capturing" their siblings during parsing. This enables more flexible and expressive document structures.

## Forward Capture `<tag (>`

Forward capture allows an element to capture content that comes AFTER it as its children.

### Basic Syntax

```stml
<div (>This text is captured by div
<!-- Result -->
<div>This text is captured by div</div>
```

### Multiple Forward Captures

Use multiple `(` characters to capture multiple siblings:

```stml
<ul ((>
  <li>Item 1</li>
  <li>Item 2</li>
  <li>Item 3</li>  <!-- Not captured -->

<!-- Result -->
<ul>
  <li>Item 1</li>
  <li>Item 2</li>
</ul>
<li>Item 3</li>
```

### Implementation Details

- Parser sets `captureDirection: 'forward'` on the element
- `captureCount` property indicates how many siblings to capture
- Captured content becomes children of the capturing element
- Maintains document order

## Backward Capture `<) tag>`

Backward capture allows an element to capture content that comes BEFORE it as its children.

### Basic Syntax

```stml
content before<) div>
<!-- Result -->
<div>content before</div>
```

### Multiple Backward Captures

```stml
first<span>second</span><)) div>
<!-- Result -->
<div>
  first
  <span>second</span>
</div>
```

### Important Notes

Text that comes AFTER a backward capture is NOT captured:

```stml
text before<) div>text after
<!-- Result -->
<div>text before</div>
text after  <!-- Remains separate -->
```

## Sandwich Capture `<= tag =>`

Sandwich capture allows an element to capture ONE sibling before AND ONE sibling after.

### Basic Syntax

```stml
<span>before</span><= wrapper =><em>after</em>
<!-- Result -->
<wrapper>
  <span>before</span>
  <em>after</em>
</wrapper>
```

### Complex Example

```stml
<header>Top</header>
<= wrapper =>
<footer>Bottom</footer>

<!-- Result -->
<wrapper>
  <header>Top</header>
  <footer>Bottom</footer>
</wrapper>
```

## Parser Behavior

### AST Properties

Elements with capture operators have these properties:
- `captureDirection`: `'forward'` | `'backward'` | `'sandwich'` | `undefined`
- `captureCount`: Number of siblings to capture (for forward/backward)

### Processing Order

1. Tokenizer identifies capture operator syntax
2. Parser creates element with capture metadata
3. Post-processing phase restructures the tree
4. Captured siblings become children

## Formatter Behavior

### STML Mode
- Preserves capture operator syntax
- Reconstructs operators from AST metadata
- Maintains original capture semantics

### XML Mode
- Removes capture operators
- Outputs standard XML with captured content as children
- No capture operator syntax in output

## Edge Cases

### Nested Captures
```stml
<outer (><inner (>deep content
<!-- Result -->
<outer>
  <inner>deep content</inner>
</outer>
```

### Mixed Capture Types
```stml
<) backward><forward (>text<= sandwich =>more
<!-- Each operates independently -->
```

### Capture with Attributes
```stml
<div class="wrapper" (>Content to capture
<!-- Attributes work normally -->
```

## Testing

See `tests/capture-operators-refactored.test.ts` for comprehensive test cases covering all capture operator behaviors.