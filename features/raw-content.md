# Raw Content

Raw content tags preserve literal text without parsing nested tags or escaping special characters. This is indicated by the `!` suffix on tag names.

## Basic Syntax

```stml
<script!>
  const x = 5;
  if (x < 10) {
    console.log("No escaping needed!");
  }
</script>

<!-- Output preserves all special characters -->
<script><![CDATA[
  const x = 5;
  if (x < 10) {
    console.log("No escaping needed!");
  }
]]></script>
```

## Features

### No Nested Tag Parsing

```stml
<code!>
  <div>This is literal text, not a tag</div>
  <span>Also literal</span>
</code>
```

### No Character Escaping

```stml
<raw!>
  Special characters: < > & " '
  All preserved literally
</raw>
```

## Raw Content with Forward Capture

Raw tags can use forward capture operators to capture a specific number of lines as literal text.

### Single Line Capture

```stml
<code! (>const x = 5;  // Captures rest of current line
const y = 10;         // This is NOT captured
```

### Multiple Line Capture

```stml
<code! ((>function test() {  // Captures current line
  return true;               // Plus one more line
}                           // This is NOT captured
```

### Smart Line Capture with Dedenting

When the raw capture tag is followed only by whitespace or a newline, it skips that line and captures the next N lines with automatic dedenting:

```stml
<code! (((>
  function test() {
    return true;
  }
// Captures 3 lines and dedents them
```

## Implementation Details

### Parser Behavior

- Elements with `!` suffix have `isRawContent: true` property
- Content inside raw tags is treated as literal text
- No recursive parsing of content

### Tokenizer Behavior

- Recognizes `!` suffix before attributes
- Special handling for raw content with capture operators
- Line-based capture happens at tokenizer level

### Formatter Behavior

#### STML Mode
- Preserves raw content tags with `!` suffix
- Content is output literally

#### XML Mode
- Wraps content in CDATA sections for XML compatibility
- Removes `!` suffix from tag name

## Important Notes

### Raw Capture Behavior

When using capture operators with raw content (`<tag! (>`):
- The capture happens at the tokenizer level for efficiency
- The element DOES get `captureDirection` and `captureCount` properties (as of latest version)
- The captured content becomes direct children
- The capture operator IS preserved in round-trip formatting

```stml
<script! (>console.log("hello");
<!-- Parses with isRawContent: true AND captureDirection: 'forward' -->
<!-- Formats as: -->
<script! (>console.log("hello");
```

## Use Cases

### Code Blocks
```stml
<code!>
  function example() {
    return x < y && y > z;
  }
</code>
```

### Configuration Data
```stml
<config!>
  server.host = "localhost"
  server.port < 8080
  debug.enabled = true
</config>
```

### Literal HTML/XML
```stml
<template!>
  <div class="example">
    <span>This is literal HTML</span>
  </div>
</template>
```

## Testing

See `tests/raw-capture.test.ts` for comprehensive test cases covering raw content behavior.