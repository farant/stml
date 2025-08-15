# XML Parser

A pure TypeScript XML parser built from scratch for Bun runtime.

## Features

- **Full XML Support**: Handles elements, attributes, text, comments, CDATA, processing instructions, and DOCTYPE declarations
- **Namespace Support**: Parses and preserves XML namespaces with prefixes
- **Tree Structure**: Builds a complete DOM-like tree structure
- **Error Handling**: Provides detailed error messages with line and column information
- **Utilities**: Includes helper functions for traversing and manipulating the XML tree
- **Serialization**: Can serialize parsed XML back to string format
- **Zero Dependencies**: Built entirely from scratch with no external dependencies

## Installation

```bash
bun install
```

## Usage

```typescript
import { parseXml, getElementsByTagName, getTextContent } from './src';

const xml = `
  <book id="1">
    <title>Example Book</title>
    <author>John Doe</author>
  </book>
`;

const document = parseXml(xml);
const title = getElementsByTagName(document, 'title')[0];
console.log(getTextContent(title)); // "Example Book"
```

## API

### Core Functions

- `parseXml(xml: string)`: Parse XML string into document tree
- `parseXmlSync(xml: string)`: Synchronous version of parseXml

### Utility Functions

- `getElementsByTagName(node, tagName)`: Find all elements with given tag name
- `getElementById(node, id)`: Find element by ID attribute
- `getTextContent(node)`: Extract text content from a node
- `toXmlString(node, indent?)`: Serialize node back to XML string
- `validateXml(xml)`: Validate XML string and return validation result

### Types

The parser provides TypeScript types for all node types:
- `DocumentNode`: Root document node
- `ElementNode`: XML element with tag name and attributes
- `TextNode`: Text content
- `CommentNode`: XML comments
- `CDataNode`: CDATA sections
- `ProcessingInstructionNode`: Processing instructions like `<?xml ...?>`
- `DocTypeNode`: DOCTYPE declarations

## Testing

Run the test suite:

```bash
bun test
```

## Example

Run the example:

```bash
bun run example.ts
```

## Architecture

The parser consists of three main components:

1. **Tokenizer** (`src/tokenizer.ts`): Lexical analysis - breaks XML into tokens
2. **Parser** (`src/parser.ts`): Syntactic analysis - builds tree structure from tokens
3. **Utils** (`src/utils.ts`): Helper functions for working with the parsed tree

## License

MIT
