# STML CLI

Command-line interface for the STML (Structured Text Markup Language) parser.

## Installation

```bash
# Install globally with Bun
bun install -g stml-parser

# Or run directly
bun cli/stml.ts [command]
```

## Commands

### `convert` / `to-xml`
Convert an STML file to XML format.

```bash
# Convert to XML and output to stdout
stml convert input.stml

# Convert with formatting
stml convert input.stml --format

# Save to file
stml convert input.stml -o output.xml --format

# Custom indentation
stml convert input.stml --format --indent 4
```

### `resolve` / `expand`
Resolve all transclusions in an STML file, creating a single combined output.

```bash
# Resolve transclusions and output to stdout
stml resolve main.stml

# Save resolved file
stml resolve main.stml -o resolved.stml

# Format the output
stml resolve main.stml --format

# Set maximum transclusion depth
stml resolve main.stml --max-depth 5
```

### `format` / `fmt`
Format or pretty-print an STML file.

```bash
# Format in place
stml format input.stml

# Save to different file
stml format input.stml -o formatted.stml

# Custom indentation
stml format input.stml --indent 4

# Sort attributes alphabetically
stml format input.stml --sort-attrs

# Format as XML
stml format input.stml --xml
```

### `parse`
Parse an STML file and display its structure or statistics.

```bash
# Display formatted structure
stml parse input.stml

# Show statistics
stml parse input.stml --stats

# Output structure as JSON
stml parse input.stml --json
```

### `validate`
Validate an STML file for syntax errors.

```bash
# Validate with feedback
stml validate input.stml

# Quiet mode (only show errors)
stml validate input.stml --quiet
```

## Examples

### Converting STML to XML

```bash
# Convert a file with fragments to XML
$ stml convert header.stml --format

<stml:fragment id="header">
  <h1>Welcome</h1>
  <nav>...</nav>
</stml:fragment>
```

### Resolving Transclusions

Given a main.stml with transclusions:
```stml
<document>
  <<./header.stml #header>>
  <main>
    <<./components/button.stml .primary>>
  </main>
</document>
```

```bash
# Resolve all file-based transclusions
$ stml resolve main.stml -o resolved.stml --format

✅ Resolved transclusions: resolved.stml
```

The output will have all transclusions expanded inline.

### Validating Files

```bash
# Check if file is valid
$ stml validate config.stml
✅ Valid STML file: config.stml

# Invalid file
$ stml validate broken.stml
❌ Invalid STML file: broken.stml
   Mismatched tags: expected </div> but got </span>
```

## File-based Transclusion

The CLI fully supports file-based transclusion with these rules:
- File selectors have a slash and no spaces (e.g., `./file.stml`)
- Can combine with CSS selectors: `<<./file.stml #id>>`
- Paths are resolved relative to the current file's directory
- Circular references are detected and prevented

## Exit Codes

- `0` - Success
- `1` - Error (file not found, parse error, etc.)

## Options Reference

### Global Options
- `-V, --version` - Display version
- `-h, --help` - Display help

### Command Options

#### convert/to-xml
- `-o, --output <file>` - Output file (default: stdout)
- `-f, --format` - Format/pretty-print output
- `--indent <spaces>` - Indentation spaces (default: 2)

#### resolve/expand
- `-o, --output <file>` - Output file (default: stdout)
- `-f, --format` - Format/pretty-print output
- `--indent <spaces>` - Indentation spaces (default: 2)
- `--max-depth <depth>` - Maximum transclusion depth (default: 10)

#### format/fmt
- `-o, --output <file>` - Output file (default: overwrites input)
- `--indent <spaces>` - Indentation spaces (default: 2)
- `--sort-attrs` - Sort attributes alphabetically
- `--xml` - Format as XML instead of STML

#### parse
- `--json` - Output structure as JSON
- `--stats` - Show document statistics

#### validate
- `--quiet` - Only show errors