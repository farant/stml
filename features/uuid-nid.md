# UUID and NanoID Support

STML provides built-in support for generating and managing UUIDs and NanoIDs, with special selector syntax for easy element identification.

## UUID (Universally Unique Identifier)

### Automatic Generation

Use a boolean `uuid` attribute to generate a UUID v4 automatically:

```stml
<element uuid>Content</element>
<!-- Formats to: -->
<element uuid="550E8400-E29B-41D4-A716-446655440000">Content</element>
```

### Features

- **Format**: Standard UUID v4 format (8-4-4-4-12 hexadecimal)
- **Uppercase**: All UUIDs are automatically uppercased for consistency
- **Uniqueness**: Each formatting generates a new UUID

### Existing UUID Handling

Existing UUID values are automatically uppercased:

```stml
<item uuid="abc12345-e29b-41d4-a716-446655440000">Content</item>
<!-- Formats to: -->
<item uuid="ABC12345-E29B-41D4-A716-446655440000">Content</item>
```

## NanoID (NID)

### Automatic Generation

Use a boolean `nid` attribute to generate a NanoID:

```stml
<element nid>Content</element>
<!-- Formats to: -->
<element nid="K8N3P5X-7Y9A2B4-C6D8E1F">Content</element>
```

### Features

- **Format**: 21 characters formatted as 7-7-7 with dashes
- **Character Set**: 0-9, A-Z (excludes O for readability)
- **Uppercase**: Always uppercase
- **O/0 Interchangeability**: O and 0 are treated as equivalent in selectors

### Existing NID Handling

```stml
<!-- Short NID kept as-is -->
<item nid="abc123">Content</item>
<!-- Formats to: -->
<item nid="ABC123">Content</item>

<!-- 21-char NID gets formatted with dashes -->
<item nid="ABC123XYZ456DEF789GHI">Content</item>
<!-- Formats to: -->
<item nid="ABC123X-YZ456DE-F789GHI">Content</item>

<!-- O characters replaced with 0 -->
<item nid="ABCO123">Content</item>
<!-- Formats to: -->
<item nid="ABC0123">Content</item>
```

## UUID/NID Prefix Selector (`##`)

The `##` selector matches elements by UUID or NID prefix, providing a concise way to identify elements.

### Basic Usage

```stml
<root>
  <item uuid="550e8400-e29b-41d4-a716-446655440000">Item 1</item>
  <item nid="K8N3P5X-7Y9A2B4-C6D8E1F">Item 2</item>
</root>
```

```javascript
// Find by UUID prefix
doc.find('##550e8');  // Matches Item 1

// Find by NID prefix
doc.find('##K8N3P');  // Matches Item 2
```

### Selector Features

#### Case Insensitive
```javascript
doc.find('##abc123');  // Same as ##ABC123
doc.find('##AbC123');  // Also matches
```

#### Dash Ignoring
Dashes in the selector are ignored, allowing flexible matching:
```javascript
// All of these match uuid="550E8400-E29B-41D4-..."
doc.find('##550e8400');
doc.find('##550e-8400');
doc.find('##550e8400-e29b');
doc.find('##550e8400e29b');
```

#### O/0 Interchangeability (NID only)
For NanoIDs, O and 0 are treated as equivalent:
```javascript
// Matches nid="ABC0123..."
doc.find('##ABCO123');  // O in selector matches 0 in NID
doc.find('##ABC0123');  // 0 in selector matches 0 in NID
```

### Short Prefixes

Use the shortest unique prefix:
```stml
<root>
  <item uuid="a50e8400-...">Item A</item>
  <item uuid="b50e8400-...">Item B</item>
  <item uuid="c50e8400-...">Item C</item>
</root>
```

```javascript
doc.find('##a');   // Matches Item A
doc.find('##b5');  // Matches Item B
doc.find('##c50'); // Matches Item C
```

### Combining with Other Selectors

```javascript
// Type selector + UUID prefix
doc.find('item##550e8');

// UUID prefix + class selector
doc.find('##550e8.primary');

// With descendant combinator
doc.find('parent ##abc');

// With child combinator
doc.find('root > ##def');
```

## Transclusion with UUID/NID

UUID/NID selectors work with transclusion:

```stml
<root>
  <template uuid="abc12345-0000-0000-0000-000000000000">
    <h1>Template Content</h1>
  </template>
  <placeholder><<##abc12>></placeholder>
</root>
```

After expansion:
```stml
<placeholder>
  <template uuid="abc12345-0000-0000-0000-000000000000">
    <h1>Template Content</h1>
  </template>
</placeholder>
```

## Fragments with UUID/NID

Fragments can have UUID/NID attributes:

```stml
<#section uuid="frag-uuid-1234-5678-9000">
  Fragment content
</#>

<!-- Can be selected with: -->
doc.find('##frag');
```

## Mixed UUID and NID

Elements can have both UUID and NID attributes:

```stml
<item uuid="550e8400-..." nid="K8N3P5X-...">Content</item>
```

Both selectors work:
```javascript
doc.find('##550e8');  // Matches by UUID
doc.find('##K8N3P');  // Matches by NID
```

## API Functions

### generateUUID()
```javascript
import { generateUUID } from 'stml-parser';

const uuid = generateUUID();
// Returns: "550E8400-E29B-41D4-A716-446655440000" (uppercase)
```

### generateNanoId(formatted = true)
```javascript
import { generateNanoId } from 'stml-parser';

const nid = generateNanoId();      // "K8N3P5X-7Y9A2B4-C6D8E1F"
const raw = generateNanoId(false); // "K8N3P5X7Y9A2B4C6D8E1F"
```

## Use Cases

### Unique Component Identification
```stml
<component nid>
  <header uuid>...</header>
  <body uuid>...</body>
  <footer uuid>...</footer>
</component>
```

### Dynamic Template References
```stml
<#template uuid>
  <div>Reusable template</div>
</#>

<output><<##template-prefix>></output>
```

### Test Data Generation
```javascript
// Generate test elements with unique IDs
for (let i = 0; i < 100; i++) {
  doc.append(`<item uuid>Item ${i}</item>`);
}
```

## Testing

See tests for UUID/NID functionality:
- `tests/uuid.test.ts` - UUID generation and formatting
- `tests/uuid-uppercase.test.ts` - Uppercase formatting
- `tests/uuid-selector.test.ts` - UUID prefix selector
- `tests/uuid-transclusion.test.ts` - UUID with transclusion
- `tests/nanoid.test.ts` - NanoID generation and selectors