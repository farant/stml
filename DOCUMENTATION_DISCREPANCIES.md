# Documentation vs Implementation Discrepancies

This document lists where the feature documentation differs from actual implementation based on test analysis.

## 1. XML Namespaces (namespaces.md)

### Documentation Claims:
- Full XML namespace support with prefixes (`<prefix:tag>`)
- Namespace declarations using `xmlns:prefix="uri"`
- Default namespace support with `xmlns`
- Namespace scope and inheritance
- Shows examples like `<svg:circle>`, `<html:div>`, etc.

### Actual Implementation:
- **PARTIAL SUPPORT**: The parser DOES recognize namespace prefixes in tag names
- Parser stores prefix in `namespacePrefix` property on ElementNode
- Formatter correctly outputs `prefix:tagName` format
- **BUT**: No namespace URI resolution or scope management
- `xmlns:prefix` attributes are treated as regular attributes, not special namespace declarations
- No default namespace support
- No namespace inheritance or shadowing

### Evidence:
- Tests in `parser.test.ts` show basic namespace prefix parsing works
- But namespace-labels.test.ts is about label namespaces (`ui::button`), not XML namespaces
- No tests for namespace URI resolution, scope, or inheritance

## 2. Raw Content with Capture (raw-content.md)

### ✅ FIXED
This issue has been resolved. Raw content with capture operators now:
- Sets `captureDirection` and `captureCount` properties correctly
- Preserves capture operators in round-trip formatting
- Works consistently with regular capture operators

The documentation has been updated to reflect the fix.

## 3. Fluent API CSS Selector for Namespaces (fluent-api.md)

### Documentation Claims:
```javascript
doc.find('svg\\:circle')  // Escaped colon for namespace prefixes
```

### Actual Implementation:
- This likely works but should be `svg\\\\:circle` (double backslash in JavaScript strings)
- The documentation shows single backslash which would be incorrect in JavaScript

## 4. Fragment Transclusion Whitespace (fragments.md)

### Minor Issue:
Documentation shows transclusion with extra spaces: `<< ##abc12 >>` 
But tests show it works with or without spaces: `<<##abc12>>`

## 5. Namespace Labels vs XML Namespaces

### Confusion Point:
The project has TWO different namespace concepts:
1. **Label namespaces** using `::` (e.g., `labels="ui::button"`) - FULLY IMPLEMENTED
2. **XML namespaces** using `:` (e.g., `<svg:circle>`) - PARTIALLY IMPLEMENTED

The namespaces.md document describes XML namespaces but the extensive namespace functionality in the codebase is actually for label namespaces.

## 6. UUID/NID Selector Documentation

### Missing Documentation:
The features folder doesn't document:
- UUID generation and `uuid` attribute
- NanoID generation and `nid` attribute  
- `##` prefix selector for UUID/NID matching
- Case-insensitive and dash-ignoring matching
- O/0 interchangeability for NID

These are significant features that should be documented.

## 7. Fragment Blocking and #? Modifier

### Documentation Accuracy:
The fragments.md correctly documents the `#?` modifier for traversing into fragments, which matches the test behavior.

## Recommendations:

1. **Update namespaces.md** to clarify it only supports namespace prefixes, not full XML namespace functionality
2. **Create uuid-nid.md** documentation file for UUID/NID features
3. **Clarify** the distinction between label namespaces (`::`) and XML namespace prefixes (`:`)
4. **Move** raw capture limitations to a more prominent position
5. **Fix** JavaScript string escaping examples in fluent-api.md
6. **Consider** either:
   - Implementing full XML namespace support to match documentation
   - OR updating documentation to reflect partial support