# Failing Tests Analysis

This document analyzes the remaining failing tests in the STML parser as of 2025-08-16.

## Summary
- **Total Tests**: 407
- **Passing**: 397
- **Failing**: 6 
- **Skipped**: 4

## Key Insight: Output Format Clarity

The codebase supports three different output formats:
1. **STML format** (`formatStml()` or `format()`): Shows STML syntax with capture operators when appropriate
2. **XML format** (`formatXml()`): Shows tree structure as XML without any STML-specific syntax
3. **AST structure**: The actual tree structure in memory

Many test failures were due to using the wrong output format. Tests that verify AST structure should use `formatXml()` to see the tree without capture syntax. This has been fixed, reducing failures from 9 to 6.

---

## Remaining Failures (All in Formatter Tests)

### 1. Empty Sandwich Capture
**File**: `tests/formatter-capture.test.ts:98`

**Input**: `<= div =>`

**Expected**: `<= div =>`

**Issue**: Empty sandwich capture might not be handling the case where there's no content correctly.

---

### 2. Adjacent Fragments Missing Blank Lines
**File**: `tests/formatter-capture.test.ts:121`

**Input**: `<#>first</#><#>second</#>`

**Expected**:
```
<#>first</#>

<#>second</#>
```

**Actual**:
```
<#>first</#>
<#>second</#>
```

**Issue**: The formatter should add blank lines between adjacent fragments, but currently doesn't.

---

### 3. Adjacent Transclusions Missing Blank Lines
**File**: `tests/formatter-capture.test.ts:144`

**Input**: `<<#first>><<#second>>`

**Expected**:
```
<<#first>>

<<#second>>
```

**Issue**: Same as fragments - need blank lines between adjacent transclusions.

---

### 4. Transclusion Between Fragments
**File**: `tests/formatter-capture.test.ts:151`

**Input**: `<#>fragment</#><<selector>><#>another</#>`

**Expected**: Blank lines between all three elements

**Issue**: Missing some blank lines in the output.

---

### 5. Forward Capture with Nested Forward Captures
**File**: `tests/formatter-capture.test.ts:160`

**Input**: `<outer (><inner (>text`

**Expected**:
```
<outer (>
  <inner (>text
```

**Actual**:
```
<outer (>
  <inner (>text
text
```

**Issue**: The text appears twice because:
- When formatting outer's captured content (inner and text as siblings)
- Inner captures its sibling (text) when formatted
- Text is also formatted separately as part of outer's content

This is a complex issue with nested captures in preserveCaptureOperators mode.

---

### 6. Document with Mixed Elements
**File**: `tests/formatter-capture.test.ts:167`

**Input**: `<header>top</header><#>fragment content</#><<.include>><footer>bottom</footer>`

**Expected**: Blank lines around fragment and transclusion

**Issue**: Missing proper blank line separation.

---

## Root Causes

### 1. Blank Line Logic (4 tests)
The current implementation tries to be smart about not doubling blank lines, but this causes it to miss adding blank lines between adjacent special elements (fragments/transclusions).

### 2. Nested Capture Formatting (1 test)
When formatting captured content that contains other capture operators, those nested operators shouldn't re-capture their siblings since they're already part of the parent capture. This requires passing context through the formatting process.

### 3. Empty Capture Handling (1 test)
Empty sandwich capture needs special handling in the formatter.

## Impact

These are all formatting/display issues in STML output mode. They don't affect:
- The parser's ability to process STML
- The AST structure
- XML output format
- Round-tripping of simple capture operators

The issues are primarily about perfecting the STML formatter's output for edge cases and special formatting rules.