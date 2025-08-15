# Changelog

A chronological log of changes made during development sessions. Each entry represents work done in response to user requests.

---

## 2025-08-15 - Comprehensive Error Handling Tests

**User Request:** Add tests for error handling, malformed tags, etc.

**Changes Made:**
- Created `tests/error-handling.test.ts` with 57 new tests
- Tests cover: malformed tags, invalid attributes, nesting errors, edge cases, fragment errors, raw content errors
- Fixed TypeScript errors by importing `NodeType` enum and using it instead of string literals
- Documented the TypeScript fix in `error_log.md`
- Updated CLAUDE.md with documentation guidelines for error_log, complications.md, and changelog
- Rewrote `example.ts` to showcase all STML features comprehensively
- Fixed TypeScript errors in example.ts (type assertions, proper type guards)

**Tests:** All 181 tests passing

---

## 2025-08-15 - Processing Instruction Clarification

**User Request:** Is the <?xml directive handled specially or is it generic?

**Changes Made:**
- Demonstrated that all processing instructions are handled generically
- Fixed bug where PI data was being truncated (only capturing first word)
- Changed from `split(' ', 2)` to `substring` approach in parser.ts:241-256
- Showed that <?xml?>, <?hello?>, <?golang?> all work the same way

---

## 2025-08-15 - innerHTML and outerHTML Methods

**User Request:** Add innerHTML/outerHTML methods, separate toStmlString and toXmlString functions

**Changes Made:**
- Added `getOuterStml`, `getOuterXml`, `getInnerStml`, `getInnerXml` functions to utils.ts
- Added corresponding methods to Stml class: `outerHTML()`, `outerXml()`, `innerHTML()`, `innerXml()`
- Kept `outerStml()` and `innerStml()` as aliases for consistency
- Split serialization into separate `toStmlString()` and `toXmlString()` functions
- Added comprehensive tests in `tests/html-methods.test.ts`

---

## 2025-08-15 - Fragment Pseudo-class Selectors

**User Request:** Add :is(fragment) and :not(fragment) selector support

**Changes Made:**
- Modified selector.ts to handle fragment as special case in :is() and :not()
- Added support for `:is(fragment)` to match fragment elements
- Added support for `:not(fragment)` to exclude fragments
- Can combine with other selectors like `.labels:is(fragment)`
- Added tests for fragment pseudo-classes

---

## 2025-08-15 - Fragment ID Querying

**User Request:** Does querying by ID find fragment tags?

**Changes Made:**
- Modified `getElementById` to check both regular `id` attribute and `fragmentId`
- Fragment IDs work with CSS selector `#id` syntax
- Added tests to verify fragment ID querying works
- Fragment IDs don't conflict with regular ID attributes

---

## 2025-08-15 - Fragment Tags Implementation

**User Request:** Add fragment tags - anonymous `<#>` and with ID `<#some-id>`

**Changes Made:**
- Modified tokenizer to handle `#` as valid tag name character for fragments
- Added `isFragment` and `fragmentId` properties to ElementNode
- Updated parser to handle fragment opening/closing tags
- Fragments support all attributes including `labels`
- Added serialization support (STML preserves syntax, XML converts to `<stml:fragment>`)
- Created comprehensive fragment tests

---

## 2025-08-15 - Remove CDATA Support

**User Request:** Remove support for CDATA syntax in favor of raw content tags

**Changes Made:**
- Removed CDATA parsing from tokenizer
- Removed CDataNode type from types.ts
- Updated all tests to use raw content tags instead
- XML serialization now converts raw content to CDATA for compatibility

---

## 2025-08-15 - STML Features: Boolean Attributes and Raw Content Tags

**User Request:** Add boolean attributes and raw content tags with `!` suffix

**Changes Made:**
- Added boolean attribute support (attributes without values get "true")
- Implemented raw content tags: `<code!>` preserves content literally
- Added smart whitespace trimming for multiline content
- Raw content tags look for exact closing tag and don't parse inner content
- Created tests for all new STML features

---

## 2025-08-15 - Rename to STML and Add Fluent API

**User Request:** Diverging from XML spec to create STML, add jQuery-like API

**Changes Made:**
- Renamed all Xml* types to Stml* 
- Renamed parse/serialize functions to use "Stml" naming
- Created `Stml` class with fluent jQuery-like API
- Added methods: find, filter, each, map, attr, addClass, removeClass, text, append, etc.
- Updated all imports and tests
- Created fluent-example.ts to demonstrate API

---

## 2025-08-15 - CSS Selector Implementation

**User Request:** Add CSS selector support with labels attribute as class equivalent

**Changes Made:**
- Implemented full CSS selector parser and matcher
- Added support for type, ID, class, attribute selectors
- Implemented pseudo-classes (:first-child, :last-child, :nth-child, :empty, :root, :not)
- Added combinators (descendant, child >, adjacent +, general sibling ~)
- `.class` syntax matches both `labels` and `class` attributes
- Fixed right-to-left matching after initial implementation was backwards
- Created ADR-002 documenting the combinator direction complexity

---

## 2025-08-15 - Initial XML Parser

**User Request:** Build XML parser from scratch in TypeScript using Bun

**Changes Made:**
- Created tokenizer.ts for lexical analysis
- Created parser.ts for syntactic analysis
- Implemented DOM-like tree structure with types.ts
- Added support for namespaces, attributes, comments, PI, DOCTYPE
- Created basic tests
- Set up Bun project with TypeScript
- Added utility functions for serialization and traversal
- Fixed TypeScript errors with verbatimModuleSyntax

---