# UUID/NanoID Transclusion Analysis

## Current Situation

We have two skipped tests in `tests/uuid-selector.test.ts`:
1. UUID selector with transclusion (`<<##abc12>>`)
2. UUID selector with fragments having uuid attributes

## The Core Issues

### 1. Transclusion Selector Processing

The current transclusion implementation in `src/transclusion.ts` has special handling for fragment selectors that starts with `#`:

```typescript
// Line 114-115 in transclusion.ts
if (node.selector.startsWith('#') && !node.selector.includes(' ') && !node.selector.includes('[')) {
  const fragmentId = node.selector.substring(1);
  // ... special fragment handling
}
```

This means `##abc12` would be incorrectly treated as a fragment selector because it starts with `#`.

### 2. Ambiguity in Selector Syntax

There's potential ambiguity between:
- `#id` - Fragment ID selector (existing)
- `##prefix` - UUID/NID prefix selector (new)

When the transclusion system sees `<<##abc12>>`, it needs to know this is a UUID prefix selector, not a fragment ID.

### 3. Fragment UUID Handling

Fragments can have UUID attributes, but the current fragment finding logic only looks for `fragmentId`, not regular attributes:

```typescript
// Current: Only finds fragments by fragmentId
const fragments = findFragments(doc, fragmentId);
```

## Possible Approaches

### Approach 1: Update Transclusion Selector Detection (Recommended)

**Changes needed:**
1. Modify the fragment selector detection to be more precise:
```typescript
// Instead of just checking startsWith('#')
if (node.selector === '#' || 
    (node.selector.startsWith('#') && 
     !node.selector.startsWith('##') && 
     !node.selector.includes(' ') && 
     !node.selector.includes('['))) {
  // Handle as fragment ID selector
}
```

2. Let CSS selector engine handle `##` selectors naturally through `querySelectorAll`

**Pros:**
- Minimal changes required
- Leverages existing CSS selector infrastructure
- Clean separation of concerns

**Cons:**
- Need to ensure fragment special handling doesn't interfere

### Approach 2: Explicit UUID Transclusion Handling

**Changes needed:**
1. Add explicit check for UUID prefix selectors:
```typescript
if (node.selector.startsWith('##')) {
  // Handle as UUID prefix selector
  const matches = querySelectorAll(doc, node.selector);
  // Process matches...
}
```

**Pros:**
- Very explicit and clear
- Could add UUID-specific features later

**Cons:**
- Duplicates logic already in CSS selector engine
- More code to maintain

### Approach 3: Unified Selector Processing

**Changes needed:**
1. Remove ALL special handling for fragments in transclusion
2. Let everything go through `querySelectorAll`
3. Update fragment handling to work through CSS selectors

**Pros:**
- Most consistent approach
- Single code path for all selectors
- Easier to maintain

**Cons:**
- Breaking change for fragment transclusion behavior
- Fragments currently return innerHTML, elements return outerHTML

## Questions to Answer

### 1. Fragment Behavior Consistency
**Question:** Should fragment transclusion continue to have special innerHTML-only behavior?

**Current behavior:**
- `<<#fragmentId>>` returns only the fragment's children (innerHTML)
- `<<.className>>` returns full element (outerHTML)

**Options:**
a) Keep special behavior for `#id` only
b) Make all transclusions consistent (always outerHTML)
c) Add syntax to control innerHTML vs outerHTML (e.g., `<<#id!>>` for innerHTML)

### 2. UUID on Fragments
**Question:** Should fragments with UUID attributes be findable via `##` selector?

**Current state:** Fragments have special `fragmentId` property, not regular `id` attribute

**Options:**
a) Allow `uuid` attribute on fragments and make `##` selector work with them
b) Keep fragments separate from UUID system
c) Auto-generate UUIDs for fragments with boolean `uuid` attribute

### 3. Selector Priority
**Question:** What happens with ambiguous selectors?

**Example:** `<<#abc123>>` 
- Could be fragment with ID "abc123"
- Could be element with ID "abc123"

**Current:** Fragments take priority

**Options:**
a) Keep fragment priority for `#` selectors
b) Return all matches (both fragments and elements)
c) Use different syntax for fragments (e.g., `<<#:abc123>>`)

### 4. Performance Considerations
**Question:** Should we optimize UUID lookups?

**Current:** Linear search through all elements

**Options:**
a) Build UUID index on first use
b) Keep it simple for now
c) Add caching layer

## Recommended Implementation Plan

### Phase 1: Fix Immediate Issues (Quick Fix)
1. Update fragment selector detection to exclude `##` prefix
2. Add tests for basic UUID transclusion
3. Document current limitations

### Phase 2: Fragment UUID Support
1. Allow `uuid` and `nid` attributes on fragments
2. Make fragments findable via `##` selector
3. Ensure formatter handles UUID generation for fragments

### Phase 3: Consistency Review (Optional)
1. Consider unifying innerHTML/outerHTML behavior
2. Add control syntax if needed (e.g., `!` suffix for innerHTML)
3. Performance optimization if needed

## Code Changes Required

### Minimal Fix (Phase 1)

```typescript
// transclusion.ts line ~114
// Change from:
if (node.selector.startsWith('#') && !node.selector.includes(' ') && !node.selector.includes('[')) {

// To:
if (node.selector.startsWith('#') && 
    !node.selector.startsWith('##') &&  // Exclude UUID selectors
    !node.selector.includes(' ') && 
    !node.selector.includes('[')) {
```

### Fragment UUID Support (Phase 2)

1. Update `matchesSelector` in `selector.ts` to handle UUID/NID on fragments
2. Ensure fragments are included in `querySelectorAll` results
3. Test thoroughly

## Testing Strategy

### Tests to Add:
1. Basic UUID transclusion: `<<##abc123>>`
2. UUID on fragments with transclusion
3. NanoID transclusion: `<<##K8N3P>>`
4. Ambiguous selector handling
5. Multiple matches for UUID prefix
6. UUID transclusion with nested transclusions
7. Performance test with many UUIDs

### Edge Cases to Consider:
1. Empty UUID prefix: `<<##>>`
2. Non-existent UUID: `<<##xyz999>>`
3. Circular transclusion with UUIDs
4. UUID on both fragment and regular element
5. Case sensitivity in UUID matching

## Decision Points for User

1. **Should we proceed with the minimal fix first?** (Recommended: Yes)

2. **Do fragments need UUID support?** (Recommended: Yes, for consistency)

3. **Should we maintain special innerHTML behavior for fragments?** (Recommended: Yes, but document clearly)

4. **Is performance a concern for UUID lookups?** (Recommended: Not yet, optimize later if needed)

5. **Should we add syntax to control innerHTML vs outerHTML?** (Recommended: Consider for future version)

## Next Steps

1. Get user feedback on the decision points
2. Implement Phase 1 (minimal fix)
3. Write comprehensive tests
4. Update documentation
5. Consider Phase 2 based on user needs