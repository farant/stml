# Fluent API (jQuery-like)

The STML parser provides a jQuery-like fluent API for intuitive document manipulation and traversal.

## Basic Usage

```javascript
import { S } from 'stml-parser';

const doc = S('<book><title>Example</title></book>');
const title = doc.find('title').text();  // "Example"
```

## Core Methods

### Selection and Traversal

#### `find(selector)`
Find all descendants matching the selector:
```javascript
doc.find('div')          // All div elements
doc.find('.className')   // Elements with class
doc.find('#id')          // Element with ID
doc.find('parent > child') // Direct children
```

#### `filter(selector)`
Filter current selection:
```javascript
doc.find('div').filter('.active')
```

#### `first()` / `last()`
Get first or last element:
```javascript
doc.find('li').first()  // First <li>
doc.find('li').last()   // Last <li>
```

#### `children(selector?)`
Get direct children:
```javascript
doc.children()          // All direct children
doc.children('div')     // Only div children
```

#### `parent()`
Get parent element:
```javascript
doc.find('#child').parent()
```

#### `siblings()`
Get sibling elements:
```javascript
doc.find('#current').siblings()
```

#### `next()` / `prev()`
Get adjacent siblings:
```javascript
element.next()   // Next sibling
element.prev()   // Previous sibling
```

### Content Manipulation

#### `text(value?)`
Get or set text content:
```javascript
doc.find('p').text()           // Get text
doc.find('p').text('New text') // Set text
```

#### `attr(name, value?)`
Get or set attributes:
```javascript
doc.find('a').attr('href')              // Get attribute
doc.find('a').attr('href', '/new-url')  // Set attribute
```

#### `addClass(className)` / `removeClass(className)`
Manage classes (via `labels` attribute):
```javascript
doc.find('div').addClass('active')
doc.find('div').removeClass('inactive')
```

#### `hasClass(className)`
Check for class:
```javascript
if (doc.find('div').hasClass('active')) {
  // ...
}
```

### DOM Manipulation

#### `append(content)`
Append content as last child:
```javascript
doc.find('ul').append('<li>New item</li>')
```

#### `prepend(content)`
Prepend content as first child:
```javascript
doc.find('ul').prepend('<li>First item</li>')
```

#### `remove()`
Remove elements from tree:
```javascript
doc.find('.deprecated').remove()
```

#### `empty()`
Remove all child content:
```javascript
doc.find('div').empty()
```

### Utility Methods

#### `each(callback)`
Iterate over selection:
```javascript
doc.find('li').each((element, index) => {
  console.log(index, element.tagName);
});
```

#### `map(callback)`
Transform selection:
```javascript
const texts = doc.find('p').map(el => S(el).text());
```

#### `length`
Get count of selected elements:
```javascript
const count = doc.find('div').length;
```

#### `get(index)`
Get element at index:
```javascript
const third = doc.find('li').get(2);
```

## Formatting Methods

### `format(options?)`
Format as STML:
```javascript
doc.format({ indent: '  ' })
```

### `formatXml(options?)`
Format as XML:
```javascript
doc.formatXml({ indent: '  ' })
```

### `formatStml(options?)`
Alias for format():
```javascript
doc.formatStml()
```

### `toString()`
Convert to STML string:
```javascript
const stml = doc.toString()
```

### `originalMarkup()`
Get original parsed text:
```javascript
const original = doc.originalMarkup()
```

## Advanced Features

### Method Chaining

All modification methods return the wrapper for chaining:
```javascript
doc.find('div')
   .addClass('highlight')
   .attr('data-processed', 'true')
   .append('<span>Note</span>')
   .parent()
   .addClass('container');
```

### Working with Fragments

```javascript
// Find and transclude fragments
const fragment = doc.find('#header');
const transclusion = doc.find('<<#header>>');
```

### XML Namespace Prefix Support

```javascript
// Double backslash needed in JavaScript strings to escape the colon
doc.find('svg\\\\:circle')
doc.find('custom\\\\:element')

// Or use String.raw for cleaner syntax
doc.find(String.raw`svg\:circle`)
```

### Label Namespace Support

```javascript
// Label namespaces use :: (no escaping needed)
doc.find('.ui::button')
doc.find('.state::active')

// Namespace prefix matching
doc.find('.ui::')  // All labels in ui:: namespace
```

## CSS Selector Support

Full CSS selector syntax:
- Type selectors: `div`, `span`
- Class selectors: `.className`
- ID selectors: `#id`
- Attribute selectors: `[attr]`, `[attr="value"]`
- Descendant: `ancestor descendant`
- Child: `parent > child`
- Multiple: `div, span`
- Combination: `div.class#id[attr]`

## Examples

### Navigation Menu
```javascript
const menu = S(`
  <nav>
    <ul>
      <li><a href="/">Home</a></li>
      <li><a href="/about">About</a></li>
      <li><a href="/contact">Contact</a></li>
    </ul>
  </nav>
`);

// Add active class to current page
menu.find('a[href="/about"]')
    .parent()
    .addClass('active');

// Get all links
const links = menu.find('a').map(a => S(a).attr('href'));
```

### Form Processing
```javascript
const form = S(formHtml);

// Disable all inputs
form.find('input').attr('disabled', 'true');

// Add required to specific fields
form.find('.required').attr('required', 'required');

// Get form data
const data = {};
form.find('input[name]').each(input => {
  const $input = S(input);
  data[$input.attr('name')] = $input.attr('value');
});
```

### Content Transformation
```javascript
const article = S(articleStml);

// Wrap all images in figure elements
article.find('img').each(img => {
  const $img = S(img);
  const src = $img.attr('src');
  const alt = $img.attr('alt');
  
  $img.parent().append(`
    <figure>
      <img src="${src}" alt="${alt}"/>
      <figcaption>${alt}</figcaption>
    </figure>
  `);
  $img.remove();
});
```

## Testing

See fluent API tests:
- `tests/fluent-api.test.ts` - Core API tests
- `tests/fluent-interface.test.ts` - Interface tests
- `fluent-example.ts` - Usage examples