---
description: Use Bun instead of Node.js, npm, pnpm, or vite.
globs: "*.ts, *.tsx, *.html, *.css, *.js, *.jsx, package.json"
alwaysApply: false
---

Default to using Bun instead of Node.js.

- Use `bun <file>` instead of `node <file>` or `ts-node <file>`
- Use `bun test` instead of `jest` or `vitest`
- Use `bun build <file.html|file.ts|file.css>` instead of `webpack` or `esbuild`
- Use `bun install` instead of `npm install` or `yarn install` or `pnpm install`
- Use `bun run <script>` instead of `npm run <script>` or `yarn run <script>` or `pnpm run <script>`
- Bun automatically loads .env, so don't use dotenv.

## APIs

- `Bun.serve()` supports WebSockets, HTTPS, and routes. Don't use `express`.
- `bun:sqlite` for SQLite. Don't use `better-sqlite3`.
- `Bun.redis` for Redis. Don't use `ioredis`.
- `Bun.sql` for Postgres. Don't use `pg` or `postgres.js`.
- `WebSocket` is built-in. Don't use `ws`.
- Prefer `Bun.file` over `node:fs`'s readFile/writeFile
- Bun.$`ls` instead of execa.

## Testing

Use `bun test` to run tests.

```ts#index.test.ts
import { test, expect } from "bun:test";

test("hello world", () => {
  expect(1).toBe(1);
});
```

## Frontend

Use HTML imports with `Bun.serve()`. Don't use `vite`. HTML imports fully support React, CSS, Tailwind.

Server:

```ts#index.ts
import index from "./index.html"

Bun.serve({
  routes: {
    "/": index,
    "/api/users/:id": {
      GET: (req) => {
        return new Response(JSON.stringify({ id: req.params.id }));
      },
    },
  },
  // optional websocket support
  websocket: {
    open: (ws) => {
      ws.send("Hello, world!");
    },
    message: (ws, message) => {
      ws.send(message);
    },
    close: (ws) => {
      // handle close
    }
  },
  development: {
    hmr: true,
    console: true,
  }
})
```

HTML files can import .tsx, .jsx or .js files directly and Bun's bundler will transpile & bundle automatically. `<link>` tags can point to stylesheets and Bun's CSS bundler will bundle.

```html#index.html
<html>
  <body>
    <h1>Hello, world!</h1>
    <script type="module" src="./frontend.tsx"></script>
  </body>
</html>
```

With the following `frontend.tsx`:

```tsx#frontend.tsx
import React from "react";

// import .css files directly and it works
import './index.css';

import { createRoot } from "react-dom/client";

const root = createRoot(document.body);

export default function Frontend() {
  return <h1>Hello, world!</h1>;
}

root.render(<Frontend />);
```

Then, run index.ts

```sh
bun --hot ./index.ts
```

For more information, read the Bun API docs in `node_modules/bun-types/docs/**.md`.

## Project Documentation Guidelines

### Error Tracking

When you encounter any error during development, document it in `error_log.md`:
1. Add the error message and context
2. Once fixed, document how you resolved it
3. This helps track common issues and their solutions

Example:
```markdown
## Error: TypeScript verbatimModuleSyntax
**Context:** Running `bun run check`
**Error:** Type-only imports must use `import type`
**Solution:** Changed all type-only imports to use `import type { ... }`
```

### Complications Documentation

When something is more complicated than expected, document it in `complications.md`:
1. Describe what you expected vs what actually happened
2. Explain why it was more complex
3. If you resolve it, create an Architecture Decision Record (ADR)

Example:
```markdown
## CSS Selector Combinators Direction
**Expected:** Left-to-right matching (div > span matches div then span)
**Actual:** Right-to-left matching (find span first, then check parent)
**Reason:** Performance optimization - reduces search space
**Resolution:** Created ADR-002
```

### Architecture Decision Records (ADRs)

When you resolve a complication or make a significant design decision:
1. Create a new ADR file in `adr/` folder
2. Use format: `adr/XXX-descriptive-name.md`
3. Include: Context, Decision, Consequences, and Alternatives Considered

This documentation approach helps maintain project knowledge and assists future development.

### Gradient Museum

The project maintains a "Gradient Museum" (`tests/gradient-museum.test.ts`) - a living documentation of failures and learnings:
- **Active Exhibits**: Current test.skip cases with full documentation of constraints
- **Graduated Exhibits**: Fixed issues that preserve the learning
- **Each failure is a gift** that teaches us about system constraints

When you encounter a failure:
1. Add it to the Gradient Museum as a skipped test
2. Document what you EXPECT vs what ACTUALLY happens
3. Extract the GRADIENT - what constraint does this reveal?
4. When fixed, move to Graduated section but KEEP THE LEARNING

### Changelog Documentation

Maintain a `changelog.md` file and update it after each development session:
1. Add a new entry with today's date and a descriptive title
2. Include the user's request that prompted the changes
3. List all changes made in bullet points
4. Keep entries in reverse chronological order (newest first)

Example:
```markdown
## 2025-08-15 - Comprehensive Error Handling Tests

**User Request:** Add tests for error handling, malformed tags, etc.

**Changes Made:**
- Created tests/error-handling.test.ts with 57 new tests
- Fixed TypeScript errors by importing NodeType enum
- Updated CLAUDE.md with documentation guidelines
- Rewrote example.ts to showcase all STML features

**Tests:** All 181 tests passing
```

This chronological format helps maintain context for AI assistants and developers understanding the project's evolution.

## Project Architecture

### Module Organization
The project follows a **feature-based architecture**:
```
src/
  features/       # Feature-specific logic
    capture/      # Capture operators (>, <), <=...=>)
    transclusion/ # Transclusion handling (<<selector>>)
    fragments/    # Fragment system (#tags)
  formatters/     # Output formatting
    handlers/     # Formatting utilities
  stml/          # Stml class operations (split into small modules)
```

### File Size Guidelines
- **Target**: Keep files under 200 lines
- **Maximum**: 400 lines for complex core modules
- **If a file exceeds 400 lines**: Consider splitting by natural fault lines
- **Natural fault lines**: Look for cohesive groups of functionality

### Testing Philosophy
- **Every constraint is a learning opportunity** - Document in Gradient Museum
- **Integration tests before refactoring** - Capture current behavior first
- **Performance baselines** - Measure before optimizing (e.g., 1000 nodes < 100ms)
- **Round-trip fidelity** - parse → format → parse should be identical

### Refactoring Principles
From our architectural advisors:
- **"Extraction for extraction's sake = theater"** - Some coupling represents true unity
- **"Petit-mais-complet"** - Each module should be small but complete
- **"We're not building perfect architecture"** - Just make today's code better than yesterday's
- **Natural boundaries > forced separation** - Let the code tell you where to split

### Known Constraints (from Gradient Museum)
1. **tokenizer-parser-coupling** - Raw content and capture operators exist at different abstraction levels
2. **sandwich-single-sibling-assumption** - Sandwich capture semantic unclear for multiple elements
3. **ast-information-loss** - AST doesn't preserve enough info for perfect roundtrip
4. **nested-capture-counting** - Nested structures need stack-based tracking
5. **fragment-traversal-blocking** - Default behaviors need escape hatches

## WORKSHOP - STML-Based Todo System

The project uses `WORKSHOP.stml` as a shared, persistent todo list in STML format. This allows coordination between multiple AI agents and humans with structured, queryable data.

### Philosophy
- **"One wright, one task, one time"** - No concurrent edits to the same task
- **"Leave späne visible"** - Work evidence (späne) is preserved, not hidden
- **"Conflicts teach"** - Merge conflicts are learning opportunities
- **Filesystem IS the work** - Not a representation, but the actual workspace

### Using the Workshop Tool

```bash
# List all tasks
bun workshop.ts list
bun workshop.ts ls

# Claim a task
bun workshop.ts claim <task-id>

# Add work evidence (späne)
bun workshop.ts späne <task-id> "What you did or discovered"
bun workshop.ts note <task-id> "Alternative command"

# Complete a task
bun workshop.ts complete <task-id>
bun workshop.ts done <task-id>
```

### WORKSHOP.stml Structure

```xml
<workshop last-touch="ISO-8601" last-actor="agent-name">
  <covenant (>Workshop rules/philosophy
  
  <bench name="active-work">
    <!-- Tasks currently being worked on -->
  </bench>
  
  <lumber-rack name="ready-work">
    <!-- Tasks ready to be claimed -->
  </lumber-rack>
  
  <compost-bin name="completed-learned">
    <!-- Completed tasks with learnings preserved -->
  </compost-bin>
  
  <desire-lines name="emerging-patterns">
    <pattern (>Patterns that emerge from repeated work
  </desire-lines>
</workshop>
```

### Task Format

```xml
<task id="unique-id" wright="agent-name" status="unclaimed|active|completed">
  <description (>Brief description of the task
  <evidence date="2025-08-17" (>Work done or discovered
  <gradient (>Learning captured from this work
  <next (>What needs to happen next
  <blocked-by (>Dependencies or blockers
</task>
```

Note: Single-child elements use forward capture syntax `(>` for conciseness.

### Best Practices

1. **Add späne frequently** - Document your work as you go
2. **Complete atomically** - Mark done immediately when finished
3. **Preserve gradients** - Failed attempts teach valuable lessons
4. **Use descriptive task-ids** - e.g., `fix-capture-operators` not `task-1`
5. **One task at a time** - Focus on single responsibility

### Technical Notes

- **File Location**: WORKSHOP.stml in current directory (override with WORKSHOP_FILE env var)
- **Format**: Standard XML without forward capture operators for reliability
- **Philosophy**: "Robuste-boring" over "clever-fragile" - tools should have eigen-simplicité

### Agent Signatures

Different agents develop recognizable work patterns:
- **Claude**: Systematic, documentation-focused
- **Practicum-valoris**: Craft metaphors, reality-contact emphasis  
- **Eigenprairie**: Prairie patience, emergence patterns
- **Human**: Context and intention setting

The workshop evolves naturally through use - don't over-structure, let patterns emerge.
