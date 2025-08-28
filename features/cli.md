# STML CLI Tool

The STML parser includes a comprehensive command-line interface for working with STML files.

## Installation & Usage

```bash
# Run directly with Bun
bun run cli/stml.ts <command> [options]

# Or make it executable
chmod +x cli/stml.ts
./cli/stml.ts <command> [options]
```

## Commands

### convert / to-xml

Convert an STML file to XML format, removing STML-specific features.

```bash
bun run cli/stml.ts convert input.stml
bun run cli/stml.ts convert input.stml -o output.xml
bun run cli/stml.ts convert input.stml --format --indent 4
```

**Options:**
- `-o, --output <file>` - Output file (default: stdout)
- `-f, --format` - Format/pretty-print the output
- `--indent <spaces>` - Indentation spaces (default: 2)

**What it does:**
- Removes capture operators
- Converts fragments to regular elements
- Expands transclusions
- Outputs standard XML

### format / fmt

Format and pretty-print an STML file while preserving all STML features.

```bash
bun run cli/stml.ts format input.stml
bun run cli/stml.ts format input.stml -o formatted.stml
bun run cli/stml.ts format input.stml --indent 4
```

**Options:**
- `-o, --output <file>` - Output file (default: stdout)
- `--indent <spaces>` - Indentation spaces (default: 2)
- `--sort-attributes` - Sort attributes alphabetically

**What it does:**
- Preserves capture operators
- Maintains fragment syntax
- Keeps transclusions
- Generates UUIDs/NIDs for boolean attributes
- Formats with consistent indentation

### resolve / expand

Resolve all transclusions in an STML file, including file-based transclusions.

```bash
bun run cli/stml.ts resolve input.stml
bun run cli/stml.ts resolve input.stml -o expanded.stml
bun run cli/stml.ts resolve input.stml --max-depth 5
```

**Options:**
- `-o, --output <file>` - Output file (default: stdout)
- `--max-depth <number>` - Maximum transclusion depth (default: 10)
- `--format` - Format the output

**What it does:**
- Expands all `<<selector>>` transclusions
- Resolves file-based transclusions `<<./file.stml>>`
- Handles nested transclusions
- Detects circular references

### parse

Parse an STML file and display its structure as JSON.

```bash
bun run cli/stml.ts parse input.stml
bun run cli/stml.ts parse input.stml --pretty
bun run cli/stml.ts parse input.stml --max-depth 3
```

**Options:**
- `--json` - Output as JSON (default)
- `--pretty` - Pretty-print JSON output
- `--max-depth <number>` - Maximum depth to display

**What it does:**
- Shows the parsed AST structure
- Useful for debugging
- Displays node types, attributes, and relationships

### query / find

Query elements in an STML file using CSS selectors.

```bash
bun run cli/stml.ts query input.stml "div.className"
bun run cli/stml.ts query input.stml "#header"
bun run cli/stml.ts query input.stml "##abc123"  # UUID prefix
bun run cli/stml.ts query input.stml ".ui::button"  # Label namespace
```

**Options:**
- `--format <type>` - Output format: text, xml, json (default: xml)
- `--content-only` - Show only text content
- `--count` - Show count of matches only

**Examples:**
```bash
# Find all buttons
bun run cli/stml.ts query app.stml "button"

# Find elements with specific class
bun run cli/stml.ts query app.stml ".primary"

# Find by UUID prefix
bun run cli/stml.ts query app.stml "##550e8"

# Complex selector
bun run cli/stml.ts query app.stml "form input[type='text']"

# Fragment traversal
bun run cli/stml.ts query app.stml "#? .item"
```

### validate

Validate an STML file for syntax errors.

```bash
bun run cli/stml.ts validate input.stml
bun run cli/stml.ts validate input.stml --verbose
```

**Options:**
- `--verbose` - Show detailed validation information
- `--quiet` - Only show errors, no success message

**What it checks:**
- Well-formed XML structure
- Matching opening/closing tags
- Valid attribute syntax
- Proper nesting
- Valid capture operator syntax

### test

Test and analyze STML file features.

```bash
bun run cli/stml.ts test input.stml
bun run cli/stml.ts test input.stml --verbose
```

**Options:**
- `--verbose` - Show detailed analysis

**What it reports:**
- File statistics (elements, attributes, text nodes)
- STML features used (capture operators, fragments, transclusions)
- UUID/NID usage
- Label namespaces
- File transclusions

## Examples

### Complete Workflow

```bash
# 1. Validate syntax
bun run cli/stml.ts validate template.stml

# 2. Format the file
bun run cli/stml.ts format template.stml -o template-formatted.stml

# 3. Resolve transclusions
bun run cli/stml.ts resolve template-formatted.stml -o template-expanded.stml

# 4. Convert to XML
bun run cli/stml.ts convert template-expanded.stml -o output.xml
```

### Querying and Extraction

```bash
# Extract all headers
bun run cli/stml.ts query document.stml "h1, h2, h3" --content-only

# Find elements by UUID
bun run cli/stml.ts query app.stml "##abc123"

# Count matching elements
bun run cli/stml.ts query app.stml ".item" --count

# Extract as JSON
bun run cli/stml.ts query app.stml "#content" --format json
```

### File Processing

```bash
# Process multiple files
for file in *.stml; do
  bun run cli/stml.ts format "$file" -o "formatted/$file"
done

# Validate all files
for file in *.stml; do
  echo "Checking $file..."
  bun run cli/stml.ts validate "$file"
done
```

## Exit Codes

- `0` - Success
- `1` - File not found or general error
- `2` - Parse error or invalid syntax
- `3` - Validation error

## Environment Variables

- `NO_COLOR` - Disable colored output
- `DEBUG` - Show debug information

## Tips

1. **Pipe Support**: All commands support stdin/stdout piping:
   ```bash
   cat input.stml | bun run cli/stml.ts format > output.stml
   ```

2. **Glob Patterns**: Use shell globbing for multiple files:
   ```bash
   bun run cli/stml.ts validate *.stml
   ```

3. **Debugging**: Use parse command to understand structure:
   ```bash
   bun run cli/stml.ts parse complex.stml --pretty
   ```

4. **Testing Selectors**: Use query to test CSS selectors:
   ```bash
   bun run cli/stml.ts query test.stml "your-selector" --count
   ```

## Security Note

File transclusion is restricted to relative paths starting with `./` for security. Parent directory traversal (`..`) and absolute paths are not allowed.