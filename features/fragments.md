# Fragments and Transclusion

Fragments are reusable content blocks that can be defined once and referenced multiple times through transclusion. They also act as **traversal boundaries** that block selectors by default.

## Fragment Definition

Fragments are defined using the `<#id>` syntax:

```stml
<#header>
  <h1>My Application</h1>
  <nav>
    <a href="/">Home</a>
    <a href="/about">About</a>
  </nav>
</#>
```

## Fragment Blocking Behavior

**Important**: Fragments block CSS selectors by default. Content inside fragments is not matched by regular selectors.

```stml
<root>
  <div labels="item">Outside Fragment</div>
  <#section>
    <div labels="item">Inside Fragment (blocked)</div>
  </#>
</root>
```

```javascript
// Regular selector only finds content outside fragments
doc.find('.item');  // Returns 1 element (Outside Fragment)

// Use #? modifier to traverse into fragments
doc.find('#? .item');  // Returns 2 elements (both items)
```

## The `#?` Modifier

The `#?` modifier allows selectors to traverse into fragments:

### Basic Usage

```javascript
// Without #?: Blocked by fragment boundaries
doc.find('.item');      // Only finds items outside fragments

// With #?: Traverses into fragments
doc.find('#? .item');   // Finds all items, including inside fragments
```

### In Transclusion

```stml
<root>
  <div labels="content">Root Content</div>
  <#section>
    <div labels="content">Fragment Content</div>
  </#>
  
  <!-- Without #?: Only transcludes root content -->
  <output1><<.content>></output1>
  
  <!-- With #?: Transcludes all content -->
  <output2><<#? .content>></output2>
</root>
```

## Transclusion

Reference fragments using the `<<#id>>` syntax:

```stml
<body>
  <<#header>>
  <main>Content here</main>
  <<#footer>>
</body>
```

## Features

### Named Fragments

Fragments must have an ID for reference:

```stml
<#sidebar>
  <div class="sidebar">
    <h3>Navigation</h3>
    <ul>
      <li>Link 1</li>
      <li>Link 2</li>
    </ul>
  </div>
</#>
```

### Fragment Scope

Fragments can be defined anywhere in the document and transcluded anywhere:

```stml
<document>
  <#reusable>This content can be reused</#>
  
  <section>
    <<#reusable>>  <!-- First use -->
  </section>
  
  <section>
    <<#reusable>>  <!-- Second use -->
  </section>
</document>
```

### Nested Fragments

Fragments can contain other fragments and transclusions:

```stml
<#outer>
  <div>
    <<#inner>>
  </div>
</#>

<#inner>
  <span>Nested content</span>
</#>
```

## Implementation Details

### Parser Behavior

- Fragment elements have `isFragment: true` property
- Fragment ID is stored in the `tagName` without the `#`
- Transclusion nodes have `type: NodeType.Transclusion`

### AST Structure

Fragment node:
```javascript
{
  type: NodeType.Element,
  tagName: "header",  // Without #
  isFragment: true,
  children: [...]
}
```

Transclusion node:
```javascript
{
  type: NodeType.Transclusion,
  selector: "#header"
}
```

### Resolution Process

1. Transclusion nodes are identified during parsing
2. `expandTransclusions()` method resolves references
3. Fragment content replaces transclusion nodes
4. Circular references are detected and prevented

## Fragment Selectors

### The `#` Selector

The `#` selector (without an ID) matches all fragment elements:

```stml
<root>
  <#section1>Content 1</#>
  <#section2>Content 2</#>
  <div>Regular element</div>
</root>
```

```javascript
// Select all fragments
doc.find('#');  // Returns 2 fragments (section1, section2)

// Combine with other selectors
doc.find('root > #');  // Direct fragment children of root
```

### Fragment vs Regular Element with ID

The `#id` selector matches BOTH fragments and regular elements with that ID:

```stml
<root>
  <div id="header">Regular element with ID</div>
  <#header>Fragment with same ID</#>
</root>
```

```javascript
// Matches both the div and the fragment
doc.find('#header');  // Returns 2 elements
```

## Advanced Features

### Complex Selectors in Transclusion

Transclusions support full CSS selector syntax:

```stml
<<.className>>              <!-- Elements with class -->
<<tagname>>                 <!-- Elements by tag -->
<<#id>>                     <!-- Fragment or element by ID -->
<<##uuid-prefix>>           <!-- Elements by UUID/NID prefix -->
<<.ui::button>>             <!-- Label namespace -->
<<#? .item>>                <!-- With fragment traversal -->
<<div.class[attr="value"]>> <!-- Complex selectors -->
```

### Multiple Transclusion

The same fragment can be transcluded multiple times:

```stml
<#copyright>© 2024 MyCompany</#>

<header><<#copyright>></header>
<footer><<#copyright>></footer>
```

## Formatter Behavior

### STML Mode
- Preserves fragment definition syntax
- Preserves transclusion syntax
- Maintains fragment structure

### XML Mode
- Fragments become regular elements without `#`
- Transclusions are expanded inline
- No special fragment syntax in output

## Use Cases

### Page Templates
```stml
<#page-template>
  <html>
    <head><<#meta-tags>></head>
    <body>
      <<#header>>
      <<#content>>
      <<#footer>>
    </body>
  </html>
</#>
```

### Reusable Components
```stml
<#button-primary>
  <button class="btn btn-primary">
    <<#button-text>>
  </button>
</#>
```

### Configuration Blocks
```stml
<#database-config>
  <host>localhost</host>
  <port>5432</port>
  <name>myapp</name>
</#>
```

## Testing

See tests for fragment behavior:
- `tests/fragments.test.ts` - Basic fragment tests
- `tests/transclusion.test.ts` - Transclusion tests
- `tests/integration/golden-paths.test.ts` - Complex fragment scenarios