# Tag Taxonomy Builder

The STML parser includes a powerful taxonomy builder that analyzes STML documents to create a comprehensive taxonomy of tags, attributes, children, and label hierarchies.

## Features

### Tag Analysis
- **Occurrence counting**: Track how many times each tag appears
- **Attribute documentation**: 
  - Required attributes (present on all instances)
  - Optional attributes (present on some instances)
  - Attribute value collection
- **Child element tracking**:
  - Required children (always present)
  - Optional children (sometimes present)
- **Parent tracking**: Which tags contain this tag
- **Namespace support**: XML namespace prefixes and fragments

### Label Hierarchy
- Builds a tree structure from label namespaces
- Tracks usage counts at each level
- Supports `::` namespace separator

## CLI Commands

### taxonomy

Generate a taxonomy from STML files or folders:

```bash
# Single file
bun cli/stml.ts taxonomy input.stml

# Entire folder (recursive)
bun cli/stml.ts taxonomy ./documents/

# With options
bun cli/stml.ts taxonomy ./docs/ \
  --output taxonomy.stml \
  --extensions .stml,.xml \
  --ignore node_modules,dist \
  --stats
```

**Options:**
- `-o, --output <file>` - Save to file instead of stdout
- `-r, --recursive` - Process folders recursively (default: true)
- `--extensions <exts>` - File extensions to include (default: .stml,.xml,.html)
- `--ignore <dirs>` - Directories to ignore (default: node_modules,.git,dist,build)
- `--max-depth <depth>` - Maximum folder depth (default: 10)
- `--stats` - Show statistics about processed files
- `--format` - Format the output (default: true)

### combine

Combine multiple STML files into one document:

```bash
# Combine all files in a folder
bun cli/stml.ts combine ./documents/

# With custom wrapper tags
bun cli/stml.ts combine ./docs/ \
  --root-tag collection \
  --wrapper-tag document \
  --add-source
```

**Options:**
- `-o, --output <file>` - Output file (default: stdout)
- `-r, --recursive` - Process folders recursively (default: true)
- `--root-tag <tag>` - Root element tag (default: document)
- `--wrapper-tag <tag>` - Wrapper for each file (default: file)
- `--add-source` - Add source attribute to wrappers (default: true)
- `--sort` - Sort files alphabetically (default: true)
- `--max-files <num>` - Maximum files to combine (default: 1000)

### folder-query

Query all STML files in a folder with a CSS selector:

```bash
# Find all buttons
bun cli/stml.ts folder-query ./docs/ 'button'

# Find elements with specific labels
bun cli/stml.ts folder-query ./docs/ '.ui::button'

# Count only
bun cli/stml.ts folder-query ./docs/ 'h1' --count-only

# Export as JSON
bun cli/stml.ts folder-query ./docs/ '[required]' --format json
```

**Options:**
- `-r, --recursive` - Process folders recursively (default: true)
- `--count-only` - Only show match counts
- `--files-only` - Only list files with matches
- `--first <n>` - Show only first N matches per file
- `--total` - Show summary statistics
- `--format <type>` - Output format: text, json, csv
- `--no-empty` - Skip files with no matches

## API Usage

### Basic Taxonomy Building

```typescript
import { TaxonomyBuilder } from 'stml-parser';

const builder = new TaxonomyBuilder();

// Add documents
builder.addDocument(doc1);
builder.addDocument(doc2);
builder.addDocuments([doc3, doc4]);

// Get taxonomy data
const taxonomy = builder.getTaxonomy();

// Generate STML output
const stmlOutput = builder.toStml();
```

### Analyzing Folders

```typescript
import { findStmlFiles, TaxonomyBuilder, parseStmlFileSync } from 'stml-parser';

const files = findStmlFiles('./documents', {
  recursive: true,
  extensions: ['.stml', '.xml'],
  ignore: ['node_modules', '.git']
});

const builder = new TaxonomyBuilder();

for (const file of files) {
  const doc = parseStmlFileSync(file);
  builder.addDocument(doc);
}

console.log(builder.toStml());
```

## Taxonomy Output Format

The generated taxonomy is itself an STML document:

```stml
<taxonomy>
  <summary documents="10" elements="500"/>
  
  <tags>
    <tag name="button" count="25">
      <attributes>
        <attr name="type" required="false" count="20" values="submit, button, reset"/>
        <attr name="class" required="true" count="25" values="primary, secondary, ..."/>
      </attributes>
      <children>
        <child name="span" required="false" count="10"/>
        <child name="icon" required="false" count="15"/>
      </children>
      <parents>
        <parent name="form"/>
        <parent name="div"/>
      </parents>
    </tag>
    <!-- More tags... -->
  </tags>
  
  <fragments>
    <fragment name="header" count="5">
      <!-- Fragment structure... -->
    </fragment>
  </fragments>
  
  <labels>
    <label name="ui" path="ui" count="100">
      <label name="button" path="ui::button" count="25">
        <label name="primary" path="ui::button::primary" count="10"/>
        <label name="secondary" path="ui::button::secondary" count="15"/>
      </label>
      <label name="form" path="ui::form" count="30">
        <label name="input" path="ui::form::input" count="20"/>
      </label>
    </label>
    <label name="theme" path="theme" count="50">
      <label name="dark" path="theme::dark" count="25"/>
      <label name="light" path="theme::light" count="25"/>
    </label>
  </labels>
</taxonomy>
```

## Use Cases

### Documentation Generation
Automatically document the structure of your STML files:
```bash
bun cli/stml.ts taxonomy ./src --output docs/taxonomy.stml
```

### Quality Assurance
Find inconsistencies in attribute usage:
```bash
bun cli/stml.ts folder-query ./src '[required]:not([required="true"])'
```

### Migration Planning
Understand tag usage before refactoring:
```bash
bun cli/stml.ts taxonomy ./legacy --stats
```

### Component Library Analysis
Document your component library structure:
```bash
bun cli/stml.ts taxonomy ./components --format > component-taxonomy.stml
```

## Advanced Features

### Batch Processing
For large directories, process files in batches:

```typescript
import { processStmlFilesInBatches, TaxonomyBuilder } from 'stml-parser';

const builder = new TaxonomyBuilder();

for await (const batch of processStmlFilesInBatches('./large-dir', 10)) {
  for (const file of batch) {
    const doc = parseStmlFileSync(file);
    builder.addDocument(doc);
  }
  console.log(`Processed ${batch.length} files...`);
}
```

### Custom Filtering
Filter files by content before processing:

```typescript
import { findStmlFiles, filterFilesByContent } from 'stml-parser';

const files = findStmlFiles('./docs');
const filtered = filterFilesByContent(files, (content, path) => {
  return content.includes('labels="important"');
});
```

### Directory Statistics
Get insights about your STML files:

```typescript
import { getDirectoryStats } from 'stml-parser';

const stats = getDirectoryStats('./documents');
console.log(`Total files: ${stats.totalFiles}`);
console.log(`Total size: ${stats.totalSize} bytes`);
console.log(`Largest file: ${stats.largestFile?.path}`);
```