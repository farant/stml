# STML Features

This directory contains detailed documentation for each STML feature.

## Core Features

### [Capture Operators](capture-operators.md)
Powerful syntax for restructuring document trees:
- Forward capture `<tag (>` - captures content after
- Backward capture `<) tag>` - captures content before  
- Sandwich capture `<= tag =>` - captures one before and one after

### [Raw Content](raw-content.md)
Literal content preservation:
- `<tag!>` syntax for raw content
- No nested tag parsing
- No character escaping
- Line-based capture with `<tag! (>` (now preserves round-trip)

### [Fragments & Transclusion](fragments.md)
Reusable content blocks with traversal boundaries:
- Define with `<#id>content</#>`
- Reference with `<<#id>>`
- Fragment blocking behavior
- `#?` modifier for traversal into fragments

### [File Transclusion](file-transclusion.md)
Include content from other STML files:
- File paths in transclusion `<<./file.stml>>`
- Combine with selectors `<<./file.stml #id>>`
- Relative and absolute paths
- Nested transclusion support

### [UUID and NanoID](uuid-nid.md)
Unique identifier generation and selection:
- Auto-generate UUID v4 with `uuid` attribute
- Auto-generate NanoID with `nid` attribute
- `##` prefix selector for UUID/NID matching
- Case-insensitive, dash-ignoring search

### [Label Namespaces](label-namespaces.md)
Hierarchical class organization with `::`:
- Namespace syntax `labels="ui::button"`
- Namespace prefix matching `.ui::`
- Multiple namespace support
- Full selector integration

### [XML Namespace Prefixes](namespaces.md)
Partial XML namespace support:
- Namespace prefixes `<prefix:tag>`
- Prefix preservation in parsing/formatting
- Note: No URI resolution or scope management

### [Fluent API](fluent-api.md)
jQuery-like manipulation:
- Method chaining
- CSS selectors with full feature support
- DOM manipulation
- Content traversal

### [CLI Tool](cli.md)
Command-line interface for STML:
- Convert between STML and XML
- Format and validate files
- Query with CSS selectors
- Resolve transclusions

## Quick Reference

| Feature | Syntax | Example |
|---------|--------|---------|
| Forward Capture | `<tag (>` | `<div (>captured text` |
| Multiple Forward | `<tag ((>` | `<ul ((><li>1</li><li>2</li>` |
| Backward Capture | `<) tag>` | `text before<) div>` |
| Sandwich Capture | `<= tag =>` | `before<= wrap =>after` |
| Raw Content | `<tag!>` | `<script!>var x = 5;</script>` |
| Raw Capture | `<tag! (>` | `<code! (>single line` |
| Fragment | `<#id>` | `<#header>content</#>` |
| Transclusion | `<<selector>>` | `<<#header>>`, `<<.class>>` |
| File Transclusion | `<<file selector>>` | `<<./file.stml #id>>` |
| Fragment Traversal | `#?` | `doc.find('#? .item')` |
| UUID Generation | `uuid` | `<element uuid>` |
| NanoID Generation | `nid` | `<element nid>` |
| UUID/NID Selector | `##prefix` | `doc.find('##abc123')` |
| Label Namespace | `labels="ns::label"` | `labels="ui::button"` |
| Namespace Match | `.ns::` | `doc.find('.ui::')` |
| XML Namespace | `<ns:tag>` | `<svg:circle>` |

## Implementation Notes

- All features are fully integrated with the parser and formatter
- STML mode preserves all special syntax
- XML mode outputs standard XML without STML extensions
- Comprehensive test coverage in `tests/` directory

## Contributing

When adding new features:
1. Create a new `.md` file in this directory
2. Document syntax, behavior, and examples
3. Include implementation details
4. Reference relevant test files
5. Update this README index