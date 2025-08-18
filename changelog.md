# Changelog

## 2025-08-18 - Capture Operator Metadata Preservation and Round-trip Fixes

**User Request:** Implement originalMarkup() to return exact original string. Fix capture operator formatting issues.

**Changes Made:**
- Fixed capture-parser.ts to preserve captureDirection and captureCount metadata after processing
- Updated formatter to handle capture operators correctly in both preserved and processed states
- Fixed backward capture formatting to output captured content before the tag
- Fixed sandwich capture formatting to properly handle before/after content
- Added logic to prevent multiple text-only nodes from being formatted inline
- Improved round-trip preservation when formatting with preserveCaptureOperators flag

**Key Insights:**
- Capture metadata must be preserved even after processing for formatter to work
- Formatter needs to "reverse" capture processing for round-trip preservation
- Multiple text nodes (from capture processing) should trigger block formatting

**Tests:** Fixed majority of capture operator tests (30 passing, 10 still failing edge cases)

## 2025-08-17 - Prairie-Wright Refactoring of Stml Class

**User Request:** Split stml.ts (816 lines) into smaller modules while maintaining fluent API

**Changes Made:**
- Created operations/ directory with specialized wright-modules:
  - query-ops.ts - find, filter, querySelector operations
  - traversal-ops.ts - parent, children, siblings, closest navigation
  - attribute-ops.ts - attr, addClass, removeClass, hasClass management
  - mutation-ops.ts - append, prepend, remove, replace DOM operations
  - content-ops.ts - text, html, innerHTML, outerHTML operations
- Created stml-refactored.ts as thin facade (~400 lines) that delegates to operations
- Maintained full fluent API compatibility with jQuery-like chaining
- Applied "Facade with Delegated Operations" pattern for prairie-patience decomposition
- Each operation module is wright-sized (50-150 lines) and single-responsibility

**Architecture Decision:**
- Chose delegation over inheritance to maintain simplicity
- Kept Stml class as facade to preserve existing API
- Operations are static methods for easy testing and reusability
- Helper methods passed as callbacks to avoid circular dependencies

## 2025-08-17 - Modularize Capture Logic

**User Request:** Extract capture logic from capture-parser.ts into src/features/capture/

**Changes Made:**
- Created modular capture feature structure in src/features/capture/
  - types.ts - Shared types and interfaces
  - detector.ts - Detection utilities for capture operators
  - forward.ts - Forward capture (>) logic
  - backward.ts - Backward capture (<) logic
  - sandwich.ts - Sandwich capture (<=...=>) logic
  - processor.ts - Main processing orchestration
  - utils.ts - Utility functions
  - index.ts - Public API and exports
- Updated parser.ts to import from new modular structure
- Maintained all existing functionality with better separation of concerns

A chronological log of changes made during development sessions. Each entry represents work done in response to user requests.

---

## 2025-08-16 - Capture Operator Round-tripping Support & Formatter Rules

**User Request:** 
1. Can capture tags be preserved through parsing and reproduced in serialized output?
2. Add formatting rules for capture operators, fragments, and transclusions

**Changes Made:**

**Round-tripping:**
- Added `preserveCaptureOperators` option to parser
- Modified parser to skip capture operator processing when flag is set
- Updated serializer to detect and output original capture syntax
- Handles forward (`<tag (>`), backward (`<) tag>`), and sandwich (`<= tag =>`) captures
- Serializer properly combines capture elements with their sibling content

**Formatting Rules:**
- Forward capture (`<tag (>`): text on same line if < 70 chars, otherwise indented
- Multiple captures (`((`, `(((`) always put content on next line indented
- Fragments (`<#>`) and transclusions (`<<>>`) get blank lines around them
- Backward (`<) tag>`) and sandwich (`<= tag =>`) format normally

**How it works:**
- Parse with `parseStml(input, { preserveCaptureOperators: true })` for round-tripping
- Formatter detects capture operators and applies special formatting rules
- Line length calculation for forward capture considers 70 character limit

**Tests:** 7 capture round-trip tests passing, 14 formatter tests passing

---

## 2025-08-16 - Fragment Boundary Selectors (Simplified Implementation)

**User Request:** Make selectors not match inside fragments by default. Use `#` to explicitly traverse into fragments, `#id` for specific fragments, `# #` for nested levels, and `#*` for any depth.

**Changes Made:**
- Simplified implementation: `#` is just a fragment selector (like a tag name)
- Fragments block selector traversal by default
- Added `#?` modifier to include fragments in traversal
- `#` selects fragment elements (like `div` selects divs)
- `#section` selects fragments with ID "section"
- `.item` doesn't match inside fragments (blocked by default)
- `#? .item` matches all items including those in fragments

**How it works:**
- `#` - selects fragment elements
- `#id` - selects element or fragment with that ID
- `##uuid` - selects by UUID prefix (unchanged)
- `#? selector` - includes fragments in traversal for that query

**Examples:**
```css
.item          /* finds items outside fragments only */
#? .item       /* finds all items including in fragments */
#              /* finds all fragment elements */
#section       /* finds fragment or element with id="section" */
parent #       /* finds fragments that are descendants of parent */
```

**Tests:** All 376 tests passing ✅

---

---

## 2025-08-16 - UUID/NanoID Transclusion Support

**User Request:** Fix transclusion to properly handle UUID/NID selectors (`##` prefix) and clarify that fragments are just elements with special innerHTML behavior during transclusion. Anonymous fragments are not addressable.

**Changes Made:**
- Simplified transclusion logic to use CSS selectors for everything
  - Removed special fragment ID detection code
  - All selectors now go through `querySelectorAll`
- Fragments automatically get innerHTML treatment, other elements get outerHTML
  - This is based on the `isFragment` property of matched elements
  - Maintains backward compatibility
- Anonymous fragments (`<#>`) are not selectable/transcludable
  - They have no ID to reference
  - Only named fragments (`<#name>`) can be transcluded
- UUID/NID selectors (`##prefix`) work correctly in transclusion
  - Fragments with uuid/nid attributes are findable
  - Same matching rules apply (case-insensitive, dash-ignoring, O/0 interchangeable)
- Added comprehensive test suite in `tests/uuid-transclusion.test.ts` (10 tests)
- Updated existing tests to reflect new behavior
- Removed `uuid-transclusion-analysis.md` as issues are resolved

**Tests:** All 391 tests passing ✅

---

## 2025-08-16 - Namespace Support for Labels

**User Request:** Add namespace support for labels using `::` separator. Labels can be namespaced like `foo::bar` or `foo::bar::baz`. Selectors like `.foo::` match all labels in that namespace, while `.foo::bar` matches exactly.

**Changes Made:**
- Updated `parseClassIdentifier()` method to handle `::` in class names
  - Supports nested namespaces (e.g., `ui::form::input`)
  - Handles edge cases like `::::` sequences
- Modified class selector matching logic for namespace support
  - `.foo::` matches all labels starting with `foo::`
  - `.foo::bar` matches exactly `foo::bar`
  - Regular labels without `::` continue to work normally
- Works with both `labels` and `class` attributes
- Added comprehensive test suite in `tests/namespace-labels.test.ts` (18 tests)
  - Tests basic namespace labels
  - Tests namespace selector matching
  - Tests complex selectors with namespaces
  - Tests edge cases
  - Tests fluent API integration
- Updated STML specification documentation
- All existing tests continue to pass

**Tests:** All 379 tests passing ✅

---

## 2025-08-16 - NanoID with Dash Formatting

**User Request:** Allow optional dashes in NIDs that are ignored (for visual/formatting purposes) with default formatting as 7-7-7 pattern.

**Changes Made:**
- Updated `generateNanoId()` to format with dashes by default (7-7-7 pattern)
  - Optional parameter to generate without formatting
  - Returns format like: `K8N3P5X-7Y9A2B4-C6D8E1F`
- Added `formatNanoId()` function to normalize dash formatting
  - Adds dashes to 21-character NIDs in 7-7-7 pattern
  - Preserves non-21-char values as-is
- Updated formatter to normalize NID dash formatting
  - Auto-formats 21-character NIDs with dashes
  - Preserves custom-length NIDs
- Updated selector to ignore dashes in NID matching
  - Dashes treated as optional formatting
  - Selector `##ABC-123` matches `ABC123XYZ...` or `ABC-123-XYZ...`
- Updated all tests for dash formatting (25 tests total)
- Updated documentation with formatting examples
- Exported `formatNanoId` from main index

**Tests:** All 361 tests passing ✅

---

## 2025-08-16 - NanoID Attribute Auto-Generation

**User Request:** Add a nanoid option with `nid` attribute that generates 21 character IDs using 0-9 and A-Z (no lowercase), excluding O for readability. The ## selector should match both uuid and nid attributes, with O/0 being interchangeable.

**Changes Made:**
- Created `generateNanoId()` function in uuid.ts
  - Generates 21 character IDs using alphabet: 0-9, A-Z (excluding O)
  - Uses crypto.getRandomValues when available for better randomness
- Modified formatter to handle `nid` attributes like `uuid`
  - Boolean `nid` attributes generate new NanoIDs on format
  - Existing nid values are uppercased and O is replaced with 0
- Updated ## selector to match both uuid and nid attributes
  - Case-insensitive matching for both
  - O and 0 are treated as interchangeable for NanoID compatibility
  - Fixed selector parser to accept full alphanumeric range (not just hex)
- Added comprehensive test suite in `tests/nanoid.test.ts` (21 tests)
- Updated STML specification documentation
- Exported `generateNanoId` from main index

**Tests:** All 357 tests passing ✅

---

## 2025-08-16 - UUID Uppercase Formatting

**User Request:** Make the formatter automatically convert all UUIDs to uppercase.

**Changes Made:**
- Modified UUID generator to return uppercase UUIDs
  - Updated `generateUUID()` to use uppercase hex digits
  - Native `crypto.randomUUID()` result is uppercased
- Updated formatter to uppercase existing UUID values
  - Any `uuid` attribute value is converted to uppercase during formatting
  - Applies to both auto-generated and existing UUIDs
- UUID prefix selector remains case-insensitive for matching
- Added test suite `tests/uuid-uppercase.test.ts` (10 tests)
- Updated existing UUID tests to expect uppercase format

**Tests:** All 336 tests passing ✅

---

## 2025-08-16 - UUID Prefix Selector (Git-style Hash Matching)

**User Request:** Add special selector `##` for matching UUIDs by prefix (like Git commit hashes). Should match ignoring dashes and only require enough characters for unique identification.

**Changes Made:**
- Added new `SelectorType.UuidPrefix` to selector system
- Implemented `##` prefix parsing in CSS selector parser
  - Can appear at start of selector: `##550e8`
  - Can combine with other selectors: `item##abc`, `##def.primary`
  - Works in complex selectors: `parent ##child`
- UUID matching logic:
  - Ignores dashes in both selector and UUID value
  - Case-insensitive comparison
  - Matches by prefix (like Git short hashes)
  - Empty prefix returns no matches
- Works with CSS selectors and transclusion syntax
- Added comprehensive test suite in `tests/uuid-selector.test.ts` (10 active tests)
- Exported selector types from main index

**Tests:** All 326 tests passing ✅ (2 skipped for future enhancement)

---

## 2025-08-16 - UUID Attribute Auto-Generation

**User Request:** Add special handling for `uuid` attribute - when it's a boolean attribute (no value), automatically generate a UUID v4 when formatting. If it already has a value, preserve it.

**Changes Made:**
- Created `src/uuid.ts` with UUID v4 generation function
  - Uses `crypto.randomUUID()` when available
  - Falls back to manual generation for older environments
- Modified formatter to detect boolean `uuid` attributes
  - When `uuid` attribute has value "true" (boolean), generates new UUID v4
  - Existing UUID values are preserved as-is
  - Works in both STML and XML formatting modes
- UUID generation happens during formatting, not parsing
  - Original document structure is preserved
  - Each format operation generates new UUIDs
- Added comprehensive test suite in `tests/uuid.test.ts` (12 tests)
- Exported `generateUUID` function from main index

**Tests:** All 316 tests passing ✅

---

## 2025-08-16 - Raw Tag Forward Capture (Line Capture) with Smart Dedenting

**User Request:** Implement forward capture for raw/literal tags where `<tag! (>` captures lines as literal text. Added smart behavior where if the tag is followed only by whitespace/newline, it skips that line and captures the next N lines with automatic dedenting.

**Changes Made:**
- Modified tokenizer to allow raw tags with forward capture operators
- Implemented line-based capture logic for raw tags with forward capture
  - `<tag! (>content` captures rest of current line if content present
  - `<tag! (>` followed by whitespace/newline skips to next line
  - `<tag! ((>` captures 2 lines, `<tag! (((>` captures 3 lines, etc.
- Smart dedenting when first line is empty:
  - Automatically removes common leading whitespace
  - Preserves relative indentation between lines
  - Empty lines remain empty
- Raw captured content is stored as literal text (no parsing)
- Parser handles raw tags with captured content (no closing tag needed)
- Added `isRawContent` getter to Stml class for checking raw elements
- Fixed Windows line ending support in line capture
- Created comprehensive test suite in tests/raw-capture.test.ts (20 tests)
- Updated existing capture operator tests to reflect new feature

**Tests:** All 304 tests passing ✅

---

## 2025-08-16 - Capture Operators Implementation

**User Request:** Add new capture operator syntax for capturing sibling nodes as children. Forward capture `<tag (>`, backward capture `<) tag >`, and sandwich capture `<= tag =>`. Bang tags with capture operators are not supported. Later clarified that nested captures should follow capture-then-process rule where inner captures process before outer captures.

**Changes Made:**
- Added new token types: ForwardCaptureTag, BackwardCaptureTag, SandwichTag
- Updated tokenizer to recognize capture syntax with parenthesis counting
- Created capture-parser.ts for post-processing capture operators
- Implemented left-to-right processing with capture-then-process rule
- Comments are transparent (not counted as siblings)
- Added parsing methods for each capture operator type
- Prevented bang tags (!) from being used with capture operators
- Only processes documents that contain capture operators (no overhead for normal docs)
- Created comprehensive tests and demo for capture operators
- Fixed multiple issues with nested capture processing order
- Resolved sandwich operators capturing wrong siblings in temporary contexts

**Tests:** All 30 capture operator tests passing ✅
- Added 7 edge case documentation tests for complex operator interactions
- Cleaned up debug files and fixed TypeScript errors
- Total: 281 tests passing

---

## 2025-08-16 - Fixed Fragment Transclusion Wrapping

**User Request:** Fragment transclusions from files should include innerHTML only, not be wrapped in `<#>` tags.

**Changes Made:**
- Modified `expandNode()` in transclusion.ts to unwrap fragment placeholders
- Added `__isTransclusionFragment` flag to identify temporary fragment wrappers
- Fragment transclusions now correctly include only children content
- Both local and file-based fragment transclusions work correctly

**Tests:** All 244 tests passing

---

## 2025-08-16 - CLI Tool for STML

**User Request:** Create a CLI tool called `stml` that can convert STML files to XML and resolve transclusions into a combined output file.

**Changes Made:**
- Created `cli/stml.ts` with comprehensive CLI functionality using Commander.js
- Implemented commands:
  - `convert`/`to-xml`: Convert STML to XML format
  - `resolve`/`expand`: Resolve all transclusions into single file
  - `format`/`fmt`: Format/pretty-print STML files
  - `parse`: Display structure and statistics
  - `validate`: Check STML syntax validity
- Added formatting options (indentation, attribute sorting)
- Support for file output or stdout
- Added `bin/stml` wrapper script for easy execution
- Created `cli/README.md` with complete documentation
- Added CLI to package.json bin field
- Proper error handling with exit codes

**Tests:** CLI tested with various test files, all commands working

---

## 2025-08-16 - File-based Transclusion Support

**User Request:** Add ability to work with files - track currentFile and cwd during parsing, support filename selectors in transclusion tags like `<< ./example.stml #header >>`. File selectors identified by having a slash and no spaces.

**Changes Made:**
- Created `src/file-parser.ts` with file parsing and context management:
  - `parseStmlFile()` and `parseStmlFileSync()` for loading STML files with context
  - `FileContext` interface tracking `currentFile` and `cwd`
  - `isFileSelector()` checks for slash and no spaces per specification
  - `parseFileTransclusionSelector()` splits file path from inner selector
  - File paths resolved relative to current file's directory
- Updated transclusion module to support file-based transclusion:
  - Added `fileContext` to `TransclusionOptions`
  - Modified `resolveTransclusion()` to detect and load external files
  - Circular file reference detection
  - Fixed double-escaping issue in `resolveNodeWithTransclusions()`
- Created test files structure:
  - `test-files/header.stml` with fragments and elements
  - `test-files/components/button.stml` for nested paths
  - `test-files/main.stml` demonstrating file transclusion usage
- Added comprehensive test suite in `tests/file-transclusion.test.ts` (10 tests)
- Created `file-transclusion-demo.ts` showing all features
- Exported file parsing functions from main index

**Tests:** All 244 tests passing

---

## 2025-08-15 - Transclusion Feature Implementation

**User Request:** Add transclusion tag `<<selector>>` - includes fragment children for `<<#id>>` or full elements for other selectors like `<<.label>>`

**Changes Made:**
- Added `TransclusionNode` type to types.ts with `selector` property
- Updated tokenizer to recognize `<<selector>>` syntax with new `Transclusion` token type
- Added `parseTransclusion()` method to tokenizer that captures content between `<<` and `>>`
- Updated parser to handle `TokenType.Transclusion` and create TransclusionNode
- Created `src/transclusion.ts` with transclusion resolution logic:
  - `resolveTransclusion()` - resolves a single transclusion node
  - `expandTransclusions()` - expands all transclusions in a document
  - `hasTransclusions()` - checks if document contains transclusions
  - Fragment selectors (`#id`) return innerHTML only
  - Other CSS selectors return full outerHTML of matches
  - Circular reference detection and max depth limits
- Updated utils and formatter to serialize transclusion nodes
- Added methods to Stml class: `expandTransclusions()`, `hasTransclusions()`, `toExpandedString()`
- Created comprehensive test suite in `tests/transclusion.test.ts` (21 tests)
- Created `transclusion-demo.ts` demonstrating the feature
- Exports transclusion functions from main index

**Tests:** All 234 tests passing

---

## 2025-08-15 - Formatting and Pretty-Printing

**User Request:** Add formatting for XML and STML

**Changes Made:**
- Created `src/formatter.ts` with comprehensive formatting system
- Added `StmlFormatter` class with configurable options:
  - Customizable indentation (spaces, tabs, or custom string)
  - Attribute sorting and splitting across lines
  - Boolean attribute handling (STML vs XML)
  - Raw content preservation (STML !) vs CDATA conversion (XML)
  - Fragment formatting (<#> in STML, <stml:fragment> in XML)
  - Whitespace preservation options
  - Maximum line length handling
- Added convenience functions: `formatStml()`, `formatXml()`, `prettyPrint()`
- Added methods to Stml class: `format()`, `formatXml()`, `prettyPrint()`
- Created comprehensive test suite in `tests/formatter.test.ts` (32 tests)
- Created `format-demo.ts` to demonstrate formatting capabilities
- Exports formatting functions and types from main index

**Tests:** All 213 tests passing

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