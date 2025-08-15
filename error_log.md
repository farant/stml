# Error Log

This file documents errors encountered during development and their solutions.

## Format
Each entry follows this structure:
- **Date**: When the error occurred
- **Command**: What command triggered the error
- **Error**: Description of the error
- **Solution**: How it was fixed

---

## 2025-08-15 - TypeScript Type Checking Errors

**Command**: `bun run check`

**Errors**:
1. Type import errors - Types must be imported using type-only imports when 'verbatimModuleSyntax' is enabled
2. Possibly undefined values - Various places where TypeScript detects possible undefined values
3. Type incompatibility with XmlNode base interface

**Solution**: ✅ Fixed
1. **Type-only imports**: Converted regular imports to type-only imports in `src/parser.ts` and `src/utils.ts` using `import type` syntax for type imports while keeping runtime values as regular imports
2. **Undefined values**: 
   - Added fallback values in `peek()` and `consume()` methods to always return a valid Token
   - Fixed `parseQName()` to explicitly return `undefined` instead of omitting the value
   - Added null checks in `example.ts` and `tests/parser.test.ts` for possibly undefined elements
   - Used fallback empty strings for array access that could be undefined (`parts[0] || ''`)
3. **XmlNode hierarchy**: Changed `children` arrays from `XmlNode[]` to `AnyXmlNode[]` in interfaces to properly handle the union type
4. **Test improvements**: Added `.toBeDefined()` checks before using non-null assertions (`!`) in tests

All TypeScript errors resolved and tests passing!

---

## 2025-08-15 - CSS Selector Combinator Logic Errors

**Command**: `bun test`

**Errors**:
1. Descendant and child combinators not working - matching 0 elements
2. Pseudo-classes :first-child and :last-child matching wrong number of elements
3. Sibling combinators not working correctly
4. Complex selectors with multiple parts failing

**Root Cause**: 
The combinator logic is reversed - it's checking if ancestors/previous siblings match the selector, but CSS combinators work forward (parent > child means "find children of parent").

**Solution**: ✅ Fixed
- Rewrote selector matching to work right-to-left as CSS requires
- The rightmost part of the selector describes what we're looking for
- The left parts describe the context/ancestors/siblings
- Created proper selector chain parsing that splits the selector into parts
- Implemented findMatchingElement to verify combinator relationships
- Key insight: "parent child" means find children in parents, not parents of children

---

## 2025-08-15 - TypeScript Possibly Undefined Errors in Selector

**Command**: `bun run check`

**Errors**:
- `rightmost` is possibly undefined when accessing array element
- `part` is possibly undefined in loop iteration

**Solution**: ✅ Fixed
- Added null check for `rightmost` after array access
- Added null check for `part` in loop iteration
- These checks prevent TypeScript's strict null checking from flagging potential undefined access

---

## 2025-08-15 - NodeType Enum Import Errors in Error Handling Tests

**Command**: `bun run check`

**Errors**:
Multiple TypeScript errors in `tests/error-handling.test.ts`:
- `error TS2345: Argument of type '"Text"' is not assignable to parameter of type 'NodeType'`
- `error TS2345: Argument of type '"Comment"' is not assignable to parameter of type 'NodeType'`
- `error TS2345: Argument of type '"ProcessingInstruction"' is not assignable to parameter of type 'NodeType'`
- `error TS2345: Argument of type '"DocType"' is not assignable to parameter of type 'NodeType'`

**Root Cause**:
The test file was comparing node types using string literals instead of the NodeType enum values.

**Solution**: ✅ Fixed
1. Added import for NodeType enum: `import { NodeType } from '../src/types';`
2. Changed all string literal comparisons to use enum values:
   - `'Text'` → `NodeType.Text`
   - `'Comment'` → `NodeType.Comment`
   - `'ProcessingInstruction'` → `NodeType.ProcessingInstruction`
   - `'DocType'` → `NodeType.DocType`
3. Also converted StmlParser and Tokenizer imports to type-only imports since they weren't used at runtime

---
