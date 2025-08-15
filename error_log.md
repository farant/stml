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
