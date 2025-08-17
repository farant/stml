# Gradient Wealth Report

*Practicum Valoris: gradiens-thesaurus-status*

## Summary
- Total Gradients Identified: 12
- Active Learning Opportunities: 8
- Graduated Gradients (Fixed): 4
- Skipped Tests (Rich Gradients): 7

## Gradient Density Score: 1.12 gradients/KLOC

## Active Gradients (Constraints to Learn From)

### forward capture with raw content
- Location: `tests/capture-roundtrip.test.ts:31`
- Type: skipped_test

### forward capture with raw content
- Location: `tests/formatter-capture.test.ts:53`
- Type: skipped_test

### sandwich capture with element children
- Location: `tests/formatter-capture.test.ts:86`
- Type: skipped_test

### forward capture with raw content - tokenizer limitation
- Location: `tests/gradient-museum.test.ts:31`
- Type: skipped_test
- Constraint: tokenizer-parser-coupling-assumptio

### formatter roundtrip with raw capture
- Location: `tests/gradient-museum.test.ts:45`
- Type: skipped_test
- Constraint: tokenizer doesn't know how to handle capture after raw tag

### sandwich capture with multiple element children
- Location: `tests/gradient-museum.test.ts:74`
- Type: skipped_test
- Constraint: sandwich operator grammar assumes one following element

### Unknown test
- Location: `tests/gradient-museum.test.ts:211`
- Type: skipped_test

### // Note: Raw content tags with forward capture are handled at the tokenizer level
- Location: `src/capture-parser.ts:80`
- Type: comment_gradient

## Graduated Gradients (Lessons Learned)

### ✅ 1. Type import errors - Types must be imported using type-only imports when 'verbatimModuleSyntax' is enabled
- Lesson: 1. **Type-only imports**: Converted regular imports to type-only imports in `src/parser.ts` and `src/utils.ts` using `import type` syntax for type imports while keeping runtime values as regular imports
2. **Undefined values**: 
   - Added fallback values in `peek()` and `consume()` methods to always return a valid Token
   - Fixed `parseQName()` to explicitly return `undefined` instead of omitting the value
   - Added null checks in `example.ts` and `tests/parser.test.ts` for possibly undefined elements
   - Used fallback empty strings for array access that could be undefined (`parts[0] || ''`)
3. **XmlNode hierarchy**: Changed `children` arrays from `XmlNode[]` to `AnyXmlNode[]` in interfaces to properly handle the union type
4. **Test improvements**: Added `.toBeDefined()` checks before using non-null assertions (`!`) in tests

### ✅ 1. Descendant and child combinators not working - matching 0 elements
- Lesson: - Rewrote selector matching to work right-to-left as CSS requires
- The rightmost part of the selector describes what we're looking for
- The left parts describe the context/ancestors/siblings
- Created proper selector chain parsing that splits the selector into parts
- Implemented findMatchingElement to verify combinator relationships
- Key insight: "parent child" means find children in parents, not parents of children

### ✅ - `rightmost` is possibly undefined when accessing array element
- Lesson: - Added null check for `rightmost` after array access
- Added null check for `part` in loop iteration
- These checks prevent TypeScript's strict null checking from flagging potential undefined access

### ✅ Multiple TypeScript errors in `tests/error-handling.test.ts`:
- Lesson: 1. Added import for NodeType enum: `import { NodeType } from '../src/types';`
2. Changed all string literal comparisons to use enum values:
   - `'Text'` → `NodeType.Text`
   - `'Comment'` → `NodeType.Comment`
   - `'ProcessingInstruction'` → `NodeType.ProcessingInstruction`
   - `'DocType'` → `NodeType.DocType`
3. Also converted StmlParser and Tokenizer imports to type-only imports since they weren't used at runtime

## Recommendations

- **High Skip Count**: 7 skipped tests indicate rich learning opportunities
  - Consider dedicating a session to understanding these constraints
- **Gradient Opportunity**: More active than fixed issues
  - Rich learning environment - embrace the confusion!
