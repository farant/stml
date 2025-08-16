# Capture Operators Implementation

## Overview

Implementing capture operators for STML - a syntax extension that allows tags to capture their sibling nodes as children.

## Syntax

1. **Forward Capture**: `<tag (>` - captures next N siblings (N = number of parentheses)
2. **Backward Capture**: `<) tag >` - captures previous N siblings  
3. **Sandwich Capture**: `<= tag =>` - captures previous and next sibling

## Core Challenge

The main challenge is handling **nested captures** with proper dependency resolution. When multiple capture operators exist at different levels, they need to be processed in the correct order to achieve the expected results.

## The Problem

Consider this example:
```stml
<outer ((>
<inner (>deep text
<span>sibling</span>
```

Expected result:
```xml
<outer>
  <inner>deep text</inner>
  <span>sibling</span>
</outer>
```

The challenge:
1. `outer` wants to capture 2 siblings
2. At parse time, siblings are: `inner`, `deep text`, `span`
3. But `inner` will capture `deep text`, reducing available siblings
4. After `inner` processes, actual siblings become: `inner (with child)`, `span`
5. These are the 2 siblings `outer` should capture

## Approaches Tried

### 1. Simple Sequential Processing (Failed)
**Approach**: Process captures left-to-right as encountered.

**Problem**: Outer captures raw siblings before inner captures process, resulting in wrong structure.

**Result**: `outer` captures `inner` and `deep text` separately, not accounting for inner's capture.

### 2. Recursive Sibling Processing (Partial Success)
**Approach**: When a forward capture is encountered, recursively process all remaining siblings first, then capture from the processed result.

**Problem**: When sandwich/backward operators are in the sibling group, they capture within the temporary processing context instead of the original document context.

**Example Issue**:
```stml
<forward (> <) backward > <= middle => <c>3</c>
```
`middle` would try to capture within the temporary sibling group, not seeing `forward` as a potential previous sibling.

### 3. Conditional Processing with isTemp Flag (Current Approach)
**Approach**: 
- Process siblings in a temporary context with `isTemp=true`
- Skip sandwich/backward capture logic when `isTemp=true`
- Only process forward captures in temporary contexts

**What Works**:
- ✅ Nested forward captures (29/30 tests passing)
- ✅ Basic capture operations
- ✅ Comment transparency
- ✅ Mixed text and element captures

**What Doesn't Work**:
- ❌ Complex sequences with mixed operator types
- ❌ Proper continuation after capture processing

### 4. Look-ahead Calculation (In Progress)
**Approach**: Calculate how many siblings will be consumed by nested captures before processing.

**Implementation**:
```typescript
// Calculate total siblings needed including those consumed by nested captures
let rawSiblingsNeeded = 0;
let effectiveCount = 0;

// For each sibling that will be captured:
// - Count the sibling itself
// - If it has forward capture, count what it will consume
// - Process all involved siblings together
// - Then capture the appropriate processed siblings
```

**Current Issue**: After processing a forward capture, the loop index advancement isn't correctly calculated, causing remaining siblings to be skipped or processed incorrectly.

## Key Insights

1. **Dependency Order**: Captures create a dependency graph - inner captures must resolve before outer ones can correctly determine their targets.

2. **Context Matters**: Sandwich and backward operators need to see siblings in their original context, not in temporary processing groups.

3. **Consumption Calculation**: Need to predict how many raw siblings will become how many processed siblings after nested captures.

4. **Right-to-Left Resolution**: While processing is left-to-right, dependency resolution is effectively right-to-left (deepest first).

## Current Status

✅ **All 30 core tests passing!**
✅ **7 edge case behavior tests documented!**
✅ **Total: 281 tests passing across entire codebase!**

## Solution

The final working approach combines several key insights:

1. **Calculate Consumption**: Before processing, calculate how many raw siblings will be consumed by nested captures
2. **Process Only What's Needed**: Process only the siblings that will be involved in the capture
3. **Temporary Context**: Use `isTemp` flag to prevent sandwich/backward captures from processing in wrong context
4. **Proper Index Management**: Skip only the siblings that were consumed, let the main loop handle the rest

### Final Algorithm

```typescript
// For forward capture:
1. Calculate how many siblings needed (accounting for nested captures)
2. Collect those siblings into a temporary document
3. Process with isTemp=true (only forward captures process)
4. Capture the appropriate number from processed result
5. Add uncaptured back to parent
6. Skip consumed siblings, continue with remaining
```

## Edge Case Behavior

The implementation has specific behavior for complex operator interactions:

1. **Captured operators in temporary context**: When sandwich or backward operators are captured by forward operators, they don't execute their capture logic
2. **Sequential sandwiches**: The first sandwich captures the second, preventing it from executing
3. **Mixed operator sequences**: Results depend on left-to-right processing order

These behaviors are documented in `tests/capture-operators-edge-cases.test.ts` as snapshot tests to detect any future changes.

## Not Implemented from Spec

Based on the original test specifications, these features were not implemented:
- **Line-start text node splitting**: Tags at the start of a line (even indented) don't break text nodes
- **XML entity escaping**: `&` is not automatically escaped to `&amp;`
- **Bang tags with capture operators**: Explicitly decided not to support this combination
2. **Consider Queue Approach**: Build a processing queue in reverse order (rightmost first)
3. **Alternative Architecture**: Consider a two-pass approach:
   - Pass 1: Build dependency graph
   - Pass 2: Process in dependency order

## Code Location

- **Tokenizer**: `src/tokenizer.ts` - Recognizes capture syntax
- **Parser**: `src/parser.ts` - Creates initial AST with capture markers
- **Capture Processor**: `src/capture-parser.ts` - Post-processes AST to apply captures
- **Tests**: `tests/capture-operators.test.ts` - Comprehensive test suite

## Technical Details

### Token Types
- `ForwardCaptureTag`
- `BackwardCaptureTag` 
- `SandwichTag`

### Node Markers
- `__forwardCapture: number` - Forward capture count
- `__backwardCapture: number` - Backward capture count
- `__sandwichCapture: boolean` - Sandwich capture flag

### Processing Rules
1. Comments are transparent (not counted as siblings)
2. Text nodes are treated as single siblings
3. Capture operators cannot have closing tags
4. Bang tags (raw content) cannot be used with capture operators