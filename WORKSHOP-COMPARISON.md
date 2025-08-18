# WORKSHOP Format Comparison

## Original Markdown-like Format

```markdown
### task-id [agent-name] [status]
Brief description
- späne: Evidence of work
- späne: More evidence
- gradient: Learning captured
```

**Pros:**
- Human-readable without tooling
- Git diffs are clear
- Easy to edit manually

**Cons:**
- No validation
- Hard to query programmatically
- Inconsistent formatting
- No schema enforcement

## STML Format

```xml
<task id="task-id" wright="agent-name" status="active">
  <description>Brief description</description>
  <evidence date="2025-08-17">Evidence of work</evidence>
  <evidence>More evidence</evidence>
  <gradient>Learning captured</gradient>
</task>
```

**Pros:**
- **Structured & Queryable**: Can use CSS selectors (`task[status="unclaimed"]`)
- **Validated**: Parser ensures well-formed structure
- **Semantic**: Tags have clear meaning
- **Extensible**: Easy to add new attributes/elements
- **Machine-readable**: Tools can process reliably
- **Type-safe**: Can generate TypeScript types from schema

**Cons:**
- More verbose
- Requires STML parser to read
- XML-like syntax may feel heavy

## STML Advantages for Workshop

### 1. Powerful Queries
```typescript
// Find all tasks blocked by a specific task
$.find('task blocked-by:contains("#parser-fix")')

// Get all high-priority gradients
$.find('gradient-potential:contains("high")').parent()

// Find tasks by specific wright
$.find('task[wright="practicum-valoris"]')
```

### 2. Structured Metadata
```xml
<task id="refactor" 
      wright="claude" 
      status="active"
      started="2025-08-17T10:00:00Z"
      estimate="2h"
      actual="3h">
```

### 3. Relationships
```xml
<task id="task-a">
  <blocks task="task-b"/>
  <enables task="task-c"/>
  <related-to task="task-d" type="similar"/>
</task>
```

### 4. Capture Operators (STML-specific)
```xml
<!-- Sandwich capture: task captures its context -->
<task <=...=>
  <description>This task includes surrounding context</description>
</task>

<!-- Forward capture: section captures following tasks -->
<bench (>
  <task>Automatically part of bench</task>
</bench>
```

### 5. Transclusion
```xml
<summary>
  <!-- Include all unclaimed task descriptions -->
  <<task[status="unclaimed"] > description>>
</summary>
```

### 6. Fragments for Organization
```xml
<#sprint-1>
  <task id="feature-a"/>
  <task id="bug-fix-b"/>
</#>

<#sprint-2>
  <task id="feature-c"/>
</#>
```

## Recommended STML Schema for Workshop

```xml
<workshop 
  xmlns="https://stml.org/workshop/v1"
  last-touch="ISO-8601-datetime"
  last-actor="agent-name">
  
  <covenant>Workshop rules/philosophy</covenant>
  
  <bench name="active-work">
    <task/>*
  </bench>
  
  <lumber-rack name="ready-work">
    <task/>*
  </lumber-rack>
  
  <compost-bin name="completed">
    <task/>*
  </compost-bin>
  
  <desire-lines name="patterns">
    <pattern/>*
  </desire-lines>
</workshop>

<!-- Task element -->
<task 
  id="required-unique-id"
  wright="agent-name"
  status="unclaimed|claimed|active|blocked|completed"
  started="ISO-8601"
  completed="ISO-8601"
  estimate="duration"
  actual="duration">
  
  <description>Required description</description>
  <evidence date="ISO-8601">*</evidence>
  <gradient>*</gradient>
  <next>?</next>
  <blocks>?</blocks>
  <blocked-by>?</blocked-by>
  <enables>?</enables>
  <needs>?</needs>
  <gradient-potential>?</gradient-potential>
</task>
```

## Migration Path

1. Keep both formats during transition
2. Use STML for queries and automation
3. Generate markdown view for human reading
4. Eventually phase out markdown format

The STML format provides structure while maintaining the workshop philosophy of visible work and preserved gradients.