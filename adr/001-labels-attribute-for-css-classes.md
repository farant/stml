# ADR-001: Use `labels` Attribute for CSS Class-like Selectors in XML

## Status
Accepted

## Context
CSS selectors were designed for HTML, which has a special `class` attribute that accepts space-separated values. XML doesn't have this convention, making it difficult to use class selectors (`.classname`) with XML documents.

We need a way to apply CSS class selector semantics to XML documents for better querying capabilities.

## Decision
We will treat the `labels` attribute in XML documents as equivalent to the `class` attribute in HTML for CSS selector matching.

This means:
- `.myLabel` selector will match elements with `labels="myLabel"`
- Multiple labels can be specified with space separation: `labels="label1 label2 label3"`
- The selector will check both `class` and `labels` attributes for compatibility

## Consequences

### Positive
- Provides a clean, semantic way to group and query XML elements
- Maintains familiar CSS selector syntax
- Doesn't conflict with existing XML attribute naming conventions
- Allows for backwards compatibility with XML that might use `class` attribute

### Negative
- Introduces a convention that's not part of standard XML
- Users need to be aware of this special attribute
- Slight performance overhead checking two attributes

## Implementation
The selector matching logic will be updated to check both `class` and `labels` attributes when evaluating class selectors.

```typescript
// When matching .className selector
const classes = element.attributes.get('class')?.split(/\s+/) || 
                element.attributes.get('labels')?.split(/\s+/) || [];
```