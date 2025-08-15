# Complications Log

This document tracks situations where implementation was more complex than initially expected.

## Format
- **Issue**: Brief description
- **Why it's complicated**: Explanation of complexity
- **ADR**: Link to Architecture Decision Record if solution found

---

## 1. CSS Selector Implementation in XML Context

**Issue**: Implementing CSS selectors for XML documents presents unique challenges compared to HTML.

**Why it's complicated**:
- XML doesn't have built-in class attributes with space-separated values like HTML
- XML namespaces complicate selector matching (e.g., `custom:element`)
- Pseudo-classes like `:visited`, `:hover` don't make sense in XML context
- Need to handle arbitrary attribute names that might conflict with CSS syntax

**Status**: Resolved
**ADR**: [001-labels-attribute-for-css-classes.md](adr/001-labels-attribute-for-css-classes.md)

---

## 2. CSS Combinator Direction Confusion

**Issue**: Implementing CSS combinators for tree traversal is conceptually challenging.

**Why it's complicated**:
- CSS selectors read left-to-right but match right-to-left
- "parent > child" means "find children of parent", not "find parent of child"  
- The querySelector needs to traverse the tree looking for elements that match the rightmost part, then verify the combinator chain
- Mixing this with compound selectors (tag.class#id) adds more complexity

**Status**: Resolved
**ADR**: [002-css-selector-matching-direction.md](adr/002-css-selector-matching-direction.md)

---