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

## 3. Fragment Boundary Selectors

**Expected:** Simple implementation where selectors respect fragment boundaries
**Actual:** Complex interaction between selector parsing, matching, and traversal

**Why it's complex:**
1. Selectors like `parent # .item` need to be understood as:
   - Find `parent` elements
   - Look for fragments inside them
   - Find `.item` inside those fragments

2. The selector parser sees `#` as an ID selector, but we need it to also mean:
   - `#` alone = any fragment
   - `#id` = specific fragment
   - `##` = UUID prefix (already implemented)

3. Fragment boundary crossing needs to be understood at multiple levels:
   - During traversal (don't descend into fragments by default)
   - During matching (complex selectors with fragment parts)
   - During combinator resolution (descendant vs fragment-descendant)

**Possible solutions:**
1. **Two-phase parsing**: Parse selector first, then analyze for fragment requirements
2. **Special combinator**: Treat space after `#` as a special fragment-crossing combinator
3. **Traversal context**: Pass fragment depth/context through all matching functions
4. **Preprocessing**: Transform `parent # .item` into a special internal representation

**Current approach:** Trying solution 3 (traversal context) but hitting complexity with complex selectors.

**Questions to resolve:**
- Should `#` be a pseudo-class like `:is(fragment)` instead?
- Should we use a different syntax like `parent >> .item` for fragment crossing?
- How to handle `#` when it could mean ID or fragment?

---

