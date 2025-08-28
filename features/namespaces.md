# XML Namespace Prefixes

STML provides **partial support** for XML namespaces through namespace prefixes. This allows elements to use prefixed tag names like `svg:circle` or `custom:element`.

## Current Support

### Namespace Prefixes ✅

Elements can have namespace prefixes which are preserved during parsing and formatting:

```stml
<doc>
  <html:div>HTML-like prefix</html:div>
  <svg:circle>SVG-like prefix</svg:circle>
  <custom:element>Custom prefix</custom:element>
</doc>
```

### What IS Supported

- **Prefix Recognition**: Parser recognizes the `:` separator in tag names
- **Prefix Storage**: Stored in `namespacePrefix` property on ElementNode
- **Prefix Preservation**: Formatter outputs the full `prefix:tagName` format
- **Attribute Preservation**: `xmlns:prefix` attributes are preserved as regular attributes

### What is NOT Supported ❌

- **Namespace URI Resolution**: No special handling of `xmlns:prefix="uri"` declarations
- **Namespace Scope**: No inheritance or scope management
- **Default Namespaces**: `xmlns="uri"` treated as a regular attribute
- **Namespace Validation**: No checking if prefixes are declared
- **Namespace Context**: No tracking of active namespaces

## Implementation Details

### Parser Behavior

- Recognizes namespace prefixes in element names
- Stores prefix in `namespacePrefix` property
- Preserves namespace declarations as attributes

### AST Structure

```javascript
{
  type: NodeType.Element,
  tagName: "title",
  namespacePrefix: "fiction",
  attributes: new Map([...]),
  children: [...]
}
```

### Tokenizer Behavior

- Recognizes `:` in tag names as namespace separator
- Validates namespace prefix format
- Preserves complete qualified names

## Example Usage

### Basic Prefixed Elements

```stml
<document>
  <text:paragraph>Regular text</text:paragraph>
  <math:equation>x² + y² = r²</math:equation>
  <code:function>calculateSum()</code:function>
</document>
```

### With xmlns Attributes (Preserved but not processed)

```stml
<!-- These attributes are preserved but don't affect parsing -->
<root xmlns:svg="http://www.w3.org/2000/svg"
      xmlns:custom="http://example.com/custom">
  <svg:circle cx="50" cy="50" r="40"/>
  <custom:widget type="slider"/>
</root>
```

## Formatter Behavior

### STML Mode
- Preserves namespace prefixes
- Maintains namespace declarations
- Formats with original qualified names

### XML Mode
- Outputs valid XML with namespaces
- Preserves namespace URIs
- Maintains namespace scope rules

## CSS Selectors with Namespace Prefixes

The fluent API requires escaping the colon in namespace prefixes:

```javascript
const doc = S(stml);
// Use double backslash in JavaScript strings
doc.find('svg\\\\:circle');     // Finds <svg:circle> elements
doc.find('custom\\\\:element'); // Finds <custom:element> elements

// Or use a raw string template
doc.find(String.raw`svg\:circle`);
```

## Use Cases

### Multiple Vocabularies
```stml
<document xmlns:html="http://www.w3.org/1999/xhtml"
          xmlns:math="http://www.w3.org/1998/Math/MathML">
  <html:p>
    The formula is:
    <math:math>
      <math:mi>x</math:mi>
      <math:mo>=</math:mo>
      <math:mn>42</math:mn>
    </math:math>
  </html:p>
</document>
```

### API Responses
```stml
<response xmlns:api="http://api.example.com/v1"
          xmlns:data="http://data.example.com">
  <api:status>success</api:status>
  <data:result>
    <data:item>Value</data:item>
  </data:result>
</response>
```

### Configuration Files
```stml
<config xmlns:db="http://database.config"
        xmlns:app="http://app.config">
  <db:connection>
    <db:host>localhost</db:host>
    <db:port>5432</db:port>
  </db:connection>
  <app:settings>
    <app:debug>true</app:debug>
  </app:settings>
</config>
```

## Testing

See namespace-related tests:
- `tests/namespaces.test.ts` - Core namespace functionality
- Parser tests for namespace handling