# File Transclusion

File transclusion allows you to include content from other STML files using a file path in the transclusion syntax. This enables modular document composition and component reuse across files.

## Basic Syntax

```stml
<!-- Include entire file -->
<<./path/to/file.stml>>

<!-- Include specific content from file -->
<<./path/to/file.stml #fragment-id>>
<<./path/to/file.stml .class-name>>
<<./path/to/file.stml tag[attr="value"]>>
```

## File Selector Detection

A selector is treated as a file path when it:
- Contains a forward slash (`/`)
- Has no spaces before the first space (if any)

```javascript
// File selectors (have slash, no spaces in path)
'./example.stml'                    // ✅ File
'../components/header.stml'          // ✅ File
'/absolute/path/file.stml'           // ✅ File

// Not file selectors (no slash)
'.class-selector'                    // ❌ CSS class
'#id-selector'                       // ❌ CSS ID
'tag[attr]'                          // ❌ CSS selector

// File with inner selector (space separates)
'./file.stml .class'                 // ✅ File + selector
'./file.stml #id'                    // ✅ File + selector
```

## File Path Resolution

### Security Restrictions

For security reasons, file transclusion has the following restrictions:
- **Only `./` relative paths are allowed** - Must start with `./`
- **No parent directory traversal** - Paths containing `..` are blocked
- **No absolute paths** - Paths starting with `/` are blocked

### Allowed Paths

Paths are resolved relative to the current file's directory:

```stml
<!-- In /project/pages/index.stml -->
<<./header.stml>>           <!-- ✅ /project/pages/header.stml -->
<<./components/button.stml>> <!-- ✅ /project/pages/components/button.stml -->
<<./deep/nested/file.stml>> <!-- ✅ /project/pages/deep/nested/file.stml -->
```

### Blocked Paths

These paths will throw security errors:

```stml
<<../shared/nav.stml>>      <!-- ❌ Parent directory traversal -->
<</etc/passwd>>             <!-- ❌ Absolute path -->
<<../../config.stml>>       <!-- ❌ Parent directory traversal -->
<<components/button.stml>>  <!-- ❌ Must start with ./ -->
```

## Combining with Selectors

After the file path, add a space and any CSS selector:

### Fragment from File

```stml
<!-- header.stml contains: -->
<#navigation>
  <nav>...</nav>
</#>

<!-- main.stml uses: -->
<<./header.stml #navigation>>
```

Result: Includes only the nav content (fragment children)

### Class Selector from File

```stml
<!-- components.stml contains: -->
<button labels="primary">Save</button>
<button labels="secondary">Cancel</button>

<!-- main.stml uses: -->
<<./components.stml .primary>>
```

Result: Includes the full `<button labels="primary">` element

### Complex Selectors

```stml
<!-- Include specific nested content -->
<<./layout.stml nav > a[href="/"]>>
<<./forms.stml input[type="text"]>>
<<./components.stml .card:first-child>>
```

## Transclusion Behavior

### Fragment vs Element

- **Fragments** (`<#id>`): Only children are included
- **Regular elements**: Full element with tag is included

```stml
<!-- source.stml -->
<#frag>Fragment content</#>
<div id="elem">Element content</div>

<!-- Using transclusion -->
<<./source.stml #frag>>  <!-- Result: Fragment content -->
<<./source.stml #elem>>  <!-- Result: <div id="elem">Element content</div> -->
```

### Multiple Matches

If a selector matches multiple elements, all are transcluded:

```stml
<!-- buttons.stml -->
<button labels="action">Save</button>
<button labels="action">Submit</button>

<!-- main.stml -->
<<./buttons.stml .action>>
<!-- Result: Both buttons are included -->
```

## API Functions

### parseStmlFile(filePath)

Parse an STML file asynchronously with file context:

```javascript
import { parseStmlFile } from 'stml-parser';

const doc = await parseStmlFile('./template.stml');
// Document includes file context for transclusion resolution
```

### parseStmlFileSync(filePath)

Parse an STML file synchronously:

```javascript
import { parseStmlFileSync } from 'stml-parser';

const doc = parseStmlFileSync('./template.stml');
```

### parseStmlWithContext(stml, context)

Parse STML string with file context for transclusion:

```javascript
import { parseStmlWithContext } from 'stml-parser';

const doc = parseStmlWithContext(stmlString, {
  currentFile: '/path/to/current.stml',
  cwd: '/path/to/project'
});
```

### parseFileTransclusionSelector(selector)

Parse a transclusion selector to extract file path and inner selector:

```javascript
import { parseFileTransclusionSelector } from 'stml-parser';

const result = parseFileTransclusionSelector('./file.stml #header');
// { filePath: './file.stml', innerSelector: '#header' }

const result2 = parseFileTransclusionSelector('.class');
// { filePath: undefined, innerSelector: '.class' }
```

### isFileSelector(selector)

Check if a selector represents a file path:

```javascript
import { isFileSelector } from 'stml-parser';

isFileSelector('./file.stml');        // true
isFileSelector('../dir/file.stml');   // true
isFileSelector('.className');         // false
isFileSelector('#id');                // false
```

## Complete Example

### File Structure

```
project/
├── main.stml
├── header.stml
├── footer.stml
└── components/
    └── button.stml
```

### header.stml

```stml
<#header>
  <h1>Welcome</h1>
  <nav>
    <a href="/">Home</a>
    <a href="/about">About</a>
  </nav>
</#>

<aside labels="sidebar">
  <h3>Quick Links</h3>
  <ul>
    <li>Guide</li>
    <li>API</li>
  </ul>
</aside>
```

### footer.stml

```stml
<#footer>
  <p>© 2025 Company</p>
  <p>All rights reserved</p>
</#>
```

### components/button.stml

```stml
<button labels="primary">Save</button>
<button labels="secondary">Cancel</button>

<#button-group>
  <div labels="buttons">
    <<.primary>>
    <<.secondary>>
  </div>
</#>
```

### main.stml

```stml
<document>
  <header>
    <<./header.stml #header>>
  </header>
  
  <div labels="layout">
    <<./header.stml .sidebar>>
    
    <main>
      <h2>Content</h2>
      <p>Main content here</p>
      
      <!-- Nested file transclusion -->
      <<./components/button.stml #button-group>>
    </main>
  </div>
  
  <footer>
    <<./footer.stml #footer>>
  </footer>
</document>
```

### Usage

```javascript
import { parseStmlFileSync, S } from 'stml-parser';

// Parse the main file
const doc = parseStmlFileSync('./main.stml');

// Expand all transclusions (file and local)
const expanded = S(doc).expandTransclusions();

// The result includes content from all referenced files
console.log(expanded.html());
```

## Error Handling

### Missing Files

If a referenced file doesn't exist, an error comment is inserted:

```stml
<<./nonexistent.stml>>
<!-- Result: Error comment about missing file -->
```

### Circular References

The system tracks loaded files to prevent infinite loops:

```stml
<!-- a.stml -->
<<./b.stml>>

<!-- b.stml -->
<<./a.stml>>  <!-- Would be detected and prevented -->
```

## Best Practices

1. **Use Relative Paths**: Makes projects portable
2. **Organize Components**: Keep reusable content in a components folder
3. **Fragment for Partials**: Use fragments for content meant to be transcluded
4. **Document Dependencies**: Comment which files are transcluded
5. **Test Paths**: Verify file paths resolve correctly

## Limitations

- File paths must use forward slashes (`/`) even on Windows
- Files must be accessible from the filesystem
- Binary files cannot be transcluded
- Large files may impact performance

## Use Cases

### Template Systems

```stml
<!-- base-template.stml -->
<html>
  <head><<./meta.stml>></head>
  <body>
    <<./header.stml #nav>>
    <main><!-- Page content here --></main>
    <<./footer.stml #copyright>>
  </body>
</html>
```

### Component Libraries

```stml
<!-- Import specific components -->
<<./ui-library/buttons.stml .primary>>
<<./ui-library/forms.stml #login-form>>
<<./ui-library/modals.stml [data-type="alert"]>>
```

### Multi-file Documentation

```stml
<!-- Compose documentation from multiple files -->
<guide>
  <<./chapters/intro.stml>>
  <<./chapters/basics.stml>>
  <<./chapters/advanced.stml>>
  <<./appendix/glossary.stml>>
</guide>
```

## Testing

See file transclusion tests:
- `tests/file-transclusion.test.ts` - Comprehensive file transclusion tests
- `test-files/` - Example files used in tests