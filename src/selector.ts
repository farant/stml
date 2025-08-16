import type { ElementNode, AnyStmlNode } from './types';
import { NodeType } from './types';

export enum SelectorType {
  Tag = 'Tag',
  Id = 'Id',
  Class = 'Class',
  Attribute = 'Attribute',
  Universal = 'Universal',
  Pseudo = 'Pseudo',
  Combinator = 'Combinator',
  UuidPrefix = 'UuidPrefix',
  Fragment = 'Fragment'  // # selector - matches fragment elements
}

export enum CombinatorType {
  Descendant = ' ',
  Child = '>',
  AdjacentSibling = '+',
  GeneralSibling = '~'
}

export interface Selector {
  type: SelectorType;
  value?: string;
  attribute?: {
    name: string;
    operator?: '=' | '~=' | '|=' | '^=' | '$=' | '*=';
    value?: string;
  };
  combinator?: CombinatorType;
  next?: Selector;
  pseudoClass?: string;
  pseudoArgs?: string;
}

export class SelectorParser {
  private input: string;
  private position: number = 0;

  constructor(selector: string) {
    this.input = selector.trim();
  }

  private peek(): string {
    return this.input[this.position] || '';
  }

  private consume(): string {
    return this.input[this.position++] || '';
  }

  private consumeWhile(predicate: (char: string) => boolean): string {
    let result = '';
    while (this.position < this.input.length && predicate(this.peek())) {
      result += this.consume();
    }
    return result;
  }

  private skipWhitespace(): void {
    this.consumeWhile(c => /\s/.test(c));
  }

  private parseIdentifier(): string {
    return this.consumeWhile(c => /[a-zA-Z0-9_-]/.test(c));
  }

  private parseClassIdentifier(): string {
    // Parse class identifier with namespace support (foo::bar::baz)
    // Also consume any : characters as part of the identifier for cases like ::::
    let result = '';
    while (this.position < this.input.length) {
      // First get alphanumeric part
      const part = this.consumeWhile(c => /[a-zA-Z0-9_-]/.test(c));
      result += part;
      
      // Check for colons (could be :: or :::: etc)
      if (this.peek() === ':') {
        // Consume all consecutive colons
        const colons = this.consumeWhile(c => c === ':');
        result += colons;
        
        // If there's no more content or it's not alphanumeric, we're done
        if (this.position >= this.input.length || !/[a-zA-Z0-9_-]/.test(this.peek())) {
          break;
        }
        // Otherwise continue to get the next part
      } else {
        break;
      }
    }
    return result;
  }

  private parseAttributeSelector(): Selector {
    this.consume(); // [
    this.skipWhitespace();
    
    const name = this.parseIdentifier();
    this.skipWhitespace();
    
    let operator: string | undefined;
    let value: string | undefined;
    
    if (this.peek() !== ']') {
      // Parse operator
      operator = this.consume();
      if (operator === '~' || operator === '|' || operator === '^' || operator === '$' || operator === '*') {
        operator += this.consume(); // =
      }
      
      this.skipWhitespace();
      
      // Parse value
      if (this.peek() === '"' || this.peek() === "'") {
        const quote = this.consume();
        value = this.consumeWhile(c => c !== quote);
        this.consume(); // closing quote
      } else {
        value = this.consumeWhile(c => c !== ']' && !/\s/.test(c));
      }
      
      this.skipWhitespace();
    }
    
    this.consume(); // ]
    
    return {
      type: SelectorType.Attribute,
      attribute: {
        name,
        operator: operator as any,
        value
      }
    };
  }

  private parsePseudoClass(): { pseudoClass: string; pseudoArgs?: string } {
    this.consume(); // :
    const name = this.parseIdentifier();
    
    let args: string | undefined;
    if (this.peek() === '(') {
      this.consume(); // (
      args = this.consumeWhile(c => c !== ')');
      this.consume(); // )
    }
    
    return { pseudoClass: name, pseudoArgs: args };
  }

  private parseSimpleSelector(): Selector {
    let selector: Selector | undefined;
    
    if (this.peek() === '*') {
      this.consume();
      selector = { type: SelectorType.Universal };
    } else if (this.peek() === '#') {
      this.consume();
      // Check for special fragment selectors
      if (this.peek() === '*') {
        // #* - not supported in simplified implementation
        this.consume();
        // Just treat as fragment selector for now
        selector = { type: SelectorType.Fragment };
      } else if (this.peek() === '#') {
        // ## - UUID/NID prefix selector
        this.consume();
        const prefix = this.consumeWhile(c => /[0-9a-zA-Z-]/.test(c));
        selector = { type: SelectorType.UuidPrefix, value: prefix };
      } else {
        // Could be #id or just # (fragment selector)
        const id = this.parseIdentifier();
        if (id) {
          // #id - ID selector
          selector = { type: SelectorType.Id, value: id };
        } else {
          // Just # - fragment selector (like a tag name for fragments)
          selector = { type: SelectorType.Fragment };
        }
      }
    } else if (this.peek() === '.') {
      this.consume();
      const className = this.parseClassIdentifier();
      selector = { type: SelectorType.Class, value: className };
    } else if (this.peek() === '[') {
      selector = this.parseAttributeSelector();
    } else if (this.peek() === ':') {
      const { pseudoClass, pseudoArgs } = this.parsePseudoClass();
      selector = { type: SelectorType.Pseudo, pseudoClass, pseudoArgs };
    } else if (/[a-zA-Z]/.test(this.peek())) {
      const tag = this.parseIdentifier();
      selector = { type: SelectorType.Tag, value: tag };
    }
    
    // Parse additional parts (class, id, attribute, pseudo) on the same element
    while (this.position < this.input.length) {
      if (this.peek() === '.') {
        this.consume();
        const className = this.parseClassIdentifier();
        selector = combineSelectors(selector!, { type: SelectorType.Class, value: className });
      } else if (this.peek() === '#') {
        this.consume();
        // Check for UUID/NID prefix selector (##)
        if (this.peek() === '#') {
          this.consume();
          // Parse UUID/NID prefix - can contain alphanumeric and dashes
          const prefix = this.consumeWhile(c => /[0-9a-zA-Z-]/.test(c));
          selector = combineSelectors(selector!, { type: SelectorType.UuidPrefix, value: prefix });
        } else {
          const id = this.parseIdentifier();
          selector = combineSelectors(selector!, { type: SelectorType.Id, value: id });
        }
      } else if (this.peek() === '[') {
        const attrSel = this.parseAttributeSelector();
        selector = combineSelectors(selector!, attrSel);
      } else if (this.peek() === ':') {
        const { pseudoClass, pseudoArgs } = this.parsePseudoClass();
        selector = combineSelectors(selector!, { type: SelectorType.Pseudo, pseudoClass, pseudoArgs });
      } else {
        break;
      }
    }
    
    return selector || { type: SelectorType.Universal };
  }

  private parseCombinator(): CombinatorType | null {
    this.skipWhitespace();
    
    if (this.peek() === '>') {
      this.consume();
      this.skipWhitespace();
      return CombinatorType.Child;
    } else if (this.peek() === '+') {
      this.consume();
      this.skipWhitespace();
      return CombinatorType.AdjacentSibling;
    } else if (this.peek() === '~') {
      this.consume();
      this.skipWhitespace();
      return CombinatorType.GeneralSibling;
    } else if (this.position < this.input.length) {
      return CombinatorType.Descendant;
    }
    
    return null;
  }

  public parse(): Selector {
    const selector = this.parseSimpleSelector();
    
    const combinator = this.parseCombinator();
    if (combinator && this.position < this.input.length) {
      selector.combinator = combinator;
      selector.next = this.parse();
    }
    
    return selector;
  }
}

function combineSelectors(base: Selector, additional: Selector): Selector {
  // For compound selectors (e.g., tag.class#id[attr]), we need to merge them
  // This creates an AND condition - all parts must match
  return {
    type: base.type, // Keep the primary type
    value: base.value,
    attribute: additional.attribute || base.attribute,
    pseudoClass: additional.pseudoClass || base.pseudoClass,
    pseudoArgs: additional.pseudoArgs || base.pseudoArgs,
    // For multiple classes, we should check all of them
    ...(additional.type === SelectorType.Class && base.type === SelectorType.Tag && {
      type: SelectorType.Tag,
      value: base.value,
      // Store class info separately for compound selectors
      _classes: additional.value
    }),
    ...(additional.type === SelectorType.Id && {
      _id: additional.value
    }),
    // Store compound selector info
    _compound: true,
    _parts: [...((base as any)._parts || [base]), additional]
  } as any;
}

export function matchesSelector(element: ElementNode, selector: Selector): boolean {
  // CSS selectors work right-to-left: "parent child" means find children in parents
  // So we need to find the rightmost selector and check if element matches it,
  // then verify the ancestor chain
  
  // First, get all parts of the selector chain
  const parts: Array<{sel: Selector, comb?: CombinatorType}> = [];
  let current: Selector | undefined = selector;
  
  while (current) {
    parts.push({
      sel: { ...current, next: undefined, combinator: undefined } as Selector,
      comb: current.combinator
    });
    current = current.next;
  }
  
  // The rightmost selector (last in the array) should match the element
  const rightmost = parts[parts.length - 1];
  if (!rightmost) {
    return false; // Empty selector chain
  }
  
  // Check compound selector for rightmost
  if ((rightmost.sel as any)._compound && (rightmost.sel as any)._parts) {
    for (const part of (rightmost.sel as any)._parts) {
      if (!matchesSimpleSelector(element, part)) {
        return false;
      }
    }
  } else if (!matchesSimpleSelector(element, rightmost.sel)) {
    return false;
  }
  
  // If there's only one part, we're done
  if (parts.length === 1) {
    return true;
  }
  
  // Now work backwards through the selector chain
  let currentEl: ElementNode = element;
  
  for (let i = parts.length - 2; i >= 0; i--) {
    const part = parts[i];
    if (!part) continue; // Shouldn't happen, but TypeScript wants this check
    
    const combinator = part.comb;
    if (!combinator) continue;
    
    // Find an element that matches based on the combinator
    const found = findMatchingElement(currentEl, part.sel, combinator);
    if (!found) return false;
    
    currentEl = found;
  }
  
  return true;
}

function findMatchingElement(element: ElementNode, selector: Selector, combinator: CombinatorType, crossFragmentBoundary: boolean = false): ElementNode | null {
  switch (combinator) {
    case CombinatorType.Descendant:
      // Find an ancestor that matches
      let ancestor = element.parent;
      while (ancestor) {
        if (ancestor.type === NodeType.Element) {
          const ancestorEl = ancestor as ElementNode;
          
          // Check if we should stop at fragment boundaries
          if (!crossFragmentBoundary && ancestorEl.isFragment) {
            // Don't cross fragment boundaries unless explicitly allowed
            return null;
          }
          
          if (matchesSimpleSelector(ancestorEl, selector)) {
            return ancestorEl;
          }
        }
        ancestor = ancestor.parent;
      }
      return null;
      
    case CombinatorType.Child:
      // Check if direct parent matches
      const parent = element.parent;
      if (parent?.type === NodeType.Element && matchesSimpleSelector(parent as ElementNode, selector)) {
        return parent as ElementNode;
      }
      return null;
      
    case CombinatorType.AdjacentSibling:
      // Find immediate previous sibling that matches
      if (!element.parent || (element.parent.type !== NodeType.Element && element.parent.type !== NodeType.Document)) {
        return null;
      }
      const siblings = 'children' in element.parent ? element.parent.children.filter(c => c.type === NodeType.Element) : [];
      const index = siblings.indexOf(element);
      if (index <= 0) return null;
      const prevSib = siblings[index - 1] as ElementNode;
      if (matchesSimpleSelector(prevSib, selector)) {
        return prevSib;
      }
      return null;
      
    case CombinatorType.GeneralSibling:
      // Find any previous sibling that matches
      if (!element.parent || (element.parent.type !== NodeType.Element && element.parent.type !== NodeType.Document)) {
        return null;
      }
      const allSiblings = 'children' in element.parent ? element.parent.children.filter(c => c.type === NodeType.Element) : [];
      const currentIndex = allSiblings.indexOf(element);
      for (let i = currentIndex - 1; i >= 0; i--) {
        if (matchesSimpleSelector(allSiblings[i] as ElementNode, selector)) {
          return allSiblings[i] as ElementNode;
        }
      }
      return null;
  }
}

function matchesSimpleSelector(element: ElementNode, selector: Selector): boolean {
  switch (selector.type) {
    case SelectorType.Universal:
      return true;
      
    case SelectorType.Tag:
      return element.tagName === selector.value;
      
    case SelectorType.Id:
      // Check regular id attribute
      if (element.attributes.get('id') === selector.value) {
        return true;
      }
      // For fragments, also check the fragmentId
      if (element.isFragment) {
        // Anonymous fragments (no ID) shouldn't be selectable by #
        // Only named fragments can be selected
        if (element.fragmentId === selector.value && selector.value !== '') {
          return true;
        }
      }
      return false;
      
    case SelectorType.Class:
      // Check both 'class' and 'labels' attributes for XML compatibility
      const classAttr = element.attributes.get('class')?.split(/\s+/) || [];
      const labelsAttr = element.attributes.get('labels')?.split(/\s+/) || [];
      const classes = [...classAttr, ...labelsAttr];
      const selectorClasses = selector.value?.split(/\s+/) || [];
      
      return selectorClasses.every(cls => {
        // Check if this is a namespace selector (ends with ::)
        if (cls.endsWith('::')) {
          const namespace = cls.slice(0, -2); // Remove trailing ::
          // Check if any class starts with this namespace
          return classes.some(c => {
            // Must start with namespace:: (not just namespace)
            return c.startsWith(namespace + '::');
          });
        } else {
          // Exact match for non-namespace selectors
          return classes.includes(cls);
        }
      });
      
    case SelectorType.Attribute:
      if (!selector.attribute) return false;
      
      const attrValue = element.attributes.get(selector.attribute.name);
      
      if (!selector.attribute.operator) {
        return attrValue !== undefined;
      } else if (!attrValue) {
        return false;
      } else {
        const expected = selector.attribute.value || '';
        
        switch (selector.attribute.operator) {
          case '=':
            return attrValue === expected;
          case '~=':
            return attrValue.split(/\s+/).includes(expected);
          case '|=':
            return attrValue === expected || attrValue.startsWith(expected + '-');
          case '^=':
            return attrValue.startsWith(expected);
          case '$=':
            return attrValue.endsWith(expected);
          case '*=':
            return attrValue.includes(expected);
          default:
            return false;
        }
      }
      
    case SelectorType.Fragment:
      // # selector matches fragment elements (like a tag selector for fragments)
      return element.isFragment || false;
      
    case SelectorType.Pseudo:
      return matchesPseudoClass(element, selector.pseudoClass || '', selector.pseudoArgs);
      
    case SelectorType.UuidPrefix:
      // Match UUID or NID attribute by prefix, ignoring dashes and treating O/0 as interchangeable
      const uuidValue = element.attributes.get('uuid');
      const nidValue = element.attributes.get('nid');
      
      // Empty prefix shouldn't match anything
      if (!selector.value || selector.value.trim() === '') return false;
      
      // Normalize the prefix for comparison
      const normalizedPrefix = selector.value.replace(/-/g, '').toLowerCase()
        .replace(/o/g, '0'); // Treat O and 0 as interchangeable
      
      // Check UUID if present
      if (uuidValue) {
        const normalizedUuid = uuidValue.replace(/-/g, '').toLowerCase();
        if (normalizedUuid.startsWith(normalizedPrefix)) {
          return true;
        }
      }
      
      // Check NID if present
      if (nidValue) {
        const normalizedNid = nidValue.replace(/-/g, '').toLowerCase()
          .replace(/o/g, '0'); // Remove dashes and treat O and 0 as interchangeable
        if (normalizedNid.startsWith(normalizedPrefix)) {
          return true;
        }
      }
      
      return false;
      
    default:
      return false;
  }
}

function matchesPseudoClass(element: ElementNode, pseudoClass: string, args?: string): boolean {
  switch (pseudoClass) {
    case 'first-child':
      const parent = element.parent;
      if (!parent || parent.type !== NodeType.Element && parent.type !== NodeType.Document) return false;
      const siblings = 'children' in parent ? parent.children.filter(c => c.type === NodeType.Element) : [];
      return siblings[0] === element;
      
    case 'last-child':
      const parent2 = element.parent;
      if (!parent2 || parent2.type !== NodeType.Element && parent2.type !== NodeType.Document) return false;
      const siblings2 = 'children' in parent2 ? parent2.children.filter(c => c.type === NodeType.Element) : [];
      return siblings2[siblings2.length - 1] === element;
      
    case 'nth-child':
      if (!args) return false;
      const parent3 = element.parent;
      if (!parent3 || parent3.type !== NodeType.Element && parent3.type !== NodeType.Document) return false;
      const siblings3 = 'children' in parent3 ? parent3.children.filter(c => c.type === NodeType.Element) : [];
      const index = siblings3.indexOf(element) + 1;
      return matchesNthExpression(index, args);
      
    case 'empty':
      return element.children.length === 0;
      
    case 'root':
      return !element.parent || element.parent.type === NodeType.Document;
      
    case 'not':
      if (!args) return false;
      // Special case for :not(fragment)
      if (args.trim() === 'fragment') {
        return !element.isFragment;
      }
      const notSelector = new SelectorParser(args).parse();
      return !matchesSelector(element, notSelector);
      
    case 'is':
      if (!args) return false;
      // Special case for :is(fragment)
      if (args.trim() === 'fragment') {
        return !!element.isFragment;
      }
      // Otherwise parse as a regular selector
      const isSelector = new SelectorParser(args).parse();
      return matchesSelector(element, isSelector);
      
    default:
      return false;
  }
}

function matchesNthExpression(index: number, expression: string): boolean {
  expression = expression.trim();
  
  if (expression === 'odd') {
    return index % 2 === 1;
  }
  
  if (expression === 'even') {
    return index % 2 === 0;
  }
  
  // Simple number
  if (/^\d+$/.test(expression)) {
    return index === parseInt(expression, 10);
  }
  
  // an+b format
  const match = expression.match(/^(\d*)n([+-]\d+)?$/);
  if (match) {
    const a = match[1] ? parseInt(match[1], 10) : 1;
    const b = match[2] ? parseInt(match[2], 10) : 0;
    
    if (a === 0) {
      return index === b;
    }
    
    return (index - b) % a === 0 && (index - b) / a >= 0;
  }
  
  return false;
}

