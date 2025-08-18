import type { ElementNode, AnyStmlNode, DocumentNode, TextNode } from './types';
import { NodeType } from './types';
import { StmlParser } from './parser';
import { 
  querySelector, 
  querySelectorAll, 
  matches, 
  closest 
} from './query';
import {
  isElement,
  isDocument,
  isText,
  getTextContent,
  toStmlString,
  getElementsByTagName,
  getElementById,
  getOuterStml,
  getOuterXml,
  getInnerStml,
  getInnerXml
} from './utils';

/**
 * STML - A fluent, jQuery-like API for working with STML documents
 */
export class Stml {
  private nodes: AnyStmlNode[];

  constructor(input: string | AnyStmlNode | AnyStmlNode[] | Stml) {
    if (typeof input === 'string') {
      // Parse STML string
      const parser = new StmlParser(input);
      const doc = parser.parse();
      this.nodes = [doc];
    } else if (input instanceof Stml) {
      // Copy from another Stml instance
      this.nodes = [...input.nodes];
    } else if (Array.isArray(input)) {
      // Array of nodes
      this.nodes = input;
    } else {
      // Single node
      this.nodes = [input];
    }
  }

  /**
   * Get the number of nodes in the collection
   */
  get length(): number {
    return this.nodes.length;
  }

  /**
   * Get a node at a specific index
   */
  get(index: number): AnyStmlNode | undefined {
    return this.nodes[index];
  }

  /**
   * Get the first node
   */
  first(): Stml {
    return new Stml(this.nodes[0] ? [this.nodes[0]] : []);
  }

  /**
   * Get the last node
   */
  last(): Stml {
    const last = this.nodes[this.nodes.length - 1];
    return new Stml(last ? [last] : []);
  }

  /**
   * Get a node at a specific index as a new Stml instance
   */
  eq(index: number): Stml {
    const node = this.nodes[index];
    return new Stml(node ? [node] : []);
  }

  /**
   * Convert to array
   */
  toArray(): AnyStmlNode[] {
    return [...this.nodes];
  }

  /**
   * Get all nodes (accessor for compatibility)
   */
  getNodes(): AnyStmlNode[] {
    return [...this.nodes];
  }

  /**
   * Find elements matching a CSS selector
   */
  find(selector: string): Stml {
    const results: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      const found = querySelectorAll(node, selector);
      results.push(...found);
    }
    
    // Remove duplicates
    const unique = Array.from(new Set(results));
    return new Stml(unique);
  }

  /**
   * Filter current elements by selector
   */
  filter(selector: string | ((node: AnyStmlNode, index: number) => boolean)): Stml {
    if (typeof selector === 'string') {
      const filtered = this.nodes.filter(node => 
        isElement(node) && matches(node, selector)
      );
      return new Stml(filtered);
    } else {
      const filtered = this.nodes.filter(selector);
      return new Stml(filtered);
    }
  }

  /**
   * Filter to only element nodes
   */
  elements(): Stml {
    return new Stml(this.nodes.filter(isElement));
  }

  /**
   * Get the parent of each element
   */
  parent(): Stml {
    const parents: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      if (node.parent && !parents.includes(node.parent)) {
        parents.push(node.parent);
      }
    }
    
    return new Stml(parents);
  }

  /**
   * Get all parents up to the document
   */
  parents(selector?: string): Stml {
    const parents: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      let current = node.parent;
      while (current) {
        if (!parents.includes(current)) {
          if (!selector || (isElement(current) && matches(current, selector))) {
            parents.push(current);
          }
        }
        current = current.parent;
      }
    }
    
    return new Stml(parents);
  }

  /**
   * Find the closest ancestor matching a selector
   */
  closest(selector: string): Stml {
    const results: ElementNode[] = [];
    
    for (const node of this.nodes) {
      if (isElement(node)) {
        const found = closest(node, selector);
        if (found && !results.includes(found)) {
          results.push(found);
        }
      }
    }
    
    return new Stml(results);
  }

  /**
   * Get the children of each element
   */
  children(selector?: string): Stml {
    const children: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        for (const child of node.children) {
          if (!children.includes(child)) {
            if (!selector || (isElement(child) && matches(child, selector))) {
              children.push(child);
            }
          }
        }
      }
    }
    
    return new Stml(children);
  }

  /**
   * Get the next sibling of each element
   */
  next(selector?: string): Stml {
    const siblings: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0 && index < parent.children.length - 1) {
            const next = parent.children[index + 1];
            if (next && (!selector || (isElement(next) && matches(next, selector)))) {
              if (!siblings.includes(next)) {
                siblings.push(next);
              }
            }
          }
        }
      }
    }
    
    return new Stml(siblings);
  }

  /**
   * Get the previous sibling of each element
   */
  prev(selector?: string): Stml {
    const siblings: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index > 0) {
            const prev = parent.children[index - 1];
            if (prev && (!selector || (isElement(prev) && matches(prev, selector)))) {
              if (!siblings.includes(prev)) {
                siblings.push(prev);
              }
            }
          }
        }
      }
    }
    
    return new Stml(siblings);
  }

  /**
   * Get all siblings of each element
   */
  siblings(selector?: string): Stml {
    const siblings: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          for (const child of parent.children) {
            if (child !== node && !siblings.includes(child)) {
              if (!selector || (isElement(child) && matches(child, selector))) {
                siblings.push(child);
              }
            }
          }
        }
      }
    }
    
    return new Stml(siblings);
  }

  /**
   * Iterate over each node
   */
  each(callback: (node: AnyStmlNode, index: number) => void | false): Stml {
    for (let i = 0; i < this.nodes.length; i++) {
      const result = callback(this.nodes[i]!, i);
      if (result === false) break;
    }
    return this;
  }

  /**
   * Map nodes to a new array
   */
  map<T>(callback: (node: AnyStmlNode, index: number) => T): T[] {
    return this.nodes.map(callback);
  }

  /**
   * Check if any element matches a selector
   */
  is(selector: string): boolean {
    return this.nodes.some(node => isElement(node) && matches(node, selector));
  }

  /**
   * Check if collection has any nodes
   */
  hasNodes(): boolean {
    return this.nodes.length > 0;
  }

  /**
   * Get or set attributes
   */
  attr(name: string): string | undefined;
  attr(name: string, value: string): Stml;
  attr(attributes: Record<string, string>): Stml;
  attr(name: string | Record<string, string>, value?: string): string | undefined | Stml {
    if (typeof name === 'string' && value === undefined) {
      // Get attribute
      const firstElement = this.nodes.find(isElement);
      return firstElement?.attributes.get(name);
    }
    
    // Set attributes
    for (const node of this.nodes) {
      if (isElement(node)) {
        if (typeof name === 'string') {
          node.attributes.set(name, value!);
        } else {
          for (const [key, val] of Object.entries(name)) {
            node.attributes.set(key, val);
          }
        }
      }
    }
    
    return this;
  }

  /**
   * Remove an attribute
   */
  removeAttr(name: string): Stml {
    for (const node of this.nodes) {
      if (isElement(node)) {
        node.attributes.delete(name);
      }
    }
    return this;
  }

  /**
   * Check if element has an attribute
   */
  hasAttr(name: string): boolean {
    return this.nodes.some(node => 
      isElement(node) && node.attributes.has(name)
    );
  }

  /**
   * Get or set text content
   */
  text(): string;
  text(content: string): Stml;
  text(content?: string): string | Stml {
    if (content === undefined) {
      // Get text
      return this.nodes.map(getTextContent).join('');
    }
    
    // Set text
    for (const node of this.nodes) {
      if (isElement(node) || isDocument(node)) {
        // Clear existing children and add text node
        node.children = [{
          type: NodeType.Text,
          content,
          parent: node
        }];
      } else if (isText(node)) {
        node.content = content;
      }
    }
    
    return this;
  }

  /**
   * Get the tag name of the first element
   */
  tagName(): string | undefined {
    const firstElement = this.nodes.find(isElement);
    return firstElement?.tagName;
  }

  /**
   * Get all attributes of the first element as an object
   */
  attributes(): Record<string, string> {
    const firstElement = this.nodes.find(isElement);
    if (!firstElement) return {};
    return Object.fromEntries(firstElement.attributes);
  }


  /**
   * Add a class (using labels attribute)
   */
  addClass(className: string): Stml {
    for (const node of this.nodes) {
      if (isElement(node)) {
        const current = node.attributes.get('labels') || '';
        const classes = current.split(/\s+/).filter(Boolean);
        if (!classes.includes(className)) {
          classes.push(className);
          node.attributes.set('labels', classes.join(' '));
        }
      }
    }
    return this;
  }

  /**
   * Remove a class (from labels attribute)
   */
  removeClass(className: string): Stml {
    for (const node of this.nodes) {
      if (isElement(node)) {
        const current = node.attributes.get('labels') || '';
        const classes = current.split(/\s+/).filter(Boolean);
        const filtered = classes.filter(c => c !== className);
        if (filtered.length > 0) {
          node.attributes.set('labels', filtered.join(' '));
        } else {
          node.attributes.delete('labels');
        }
      }
    }
    return this;
  }

  /**
   * Toggle a class
   */
  toggleClass(className: string): Stml {
    for (const node of this.nodes) {
      if (isElement(node)) {
        const current = node.attributes.get('labels') || '';
        const classes = current.split(/\s+/).filter(Boolean);
        const index = classes.indexOf(className);
        if (index >= 0) {
          classes.splice(index, 1);
        } else {
          classes.push(className);
        }
        
        if (classes.length > 0) {
          node.attributes.set('labels', classes.join(' '));
        } else {
          node.attributes.delete('labels');
        }
      }
    }
    return this;
  }

  /**
   * Check if element has a class
   */
  hasClass(className: string): boolean {
    return this.nodes.some(node => {
      if (!isElement(node)) return false;
      const labels = node.attributes.get('labels') || '';
      const classes = labels.split(/\s+/);
      return classes.includes(className);
    });
  }

  /**
   * Append child nodes
   */
  append(content: string | AnyStmlNode | AnyStmlNode[] | Stml): Stml {
    const nodesToAppend = this.parseContent(content);
    
    for (const parent of this.nodes) {
      if ((isElement(parent) || isDocument(parent)) && 'children' in parent) {
        for (const node of nodesToAppend) {
          const clone = this.cloneNode(node);
          clone.parent = parent;
          parent.children.push(clone);
        }
      }
    }
    
    return this;
  }

  /**
   * Prepend child nodes
   */
  prepend(content: string | AnyStmlNode | AnyStmlNode[] | Stml): Stml {
    const nodesToPrepend = this.parseContent(content);
    
    for (const parent of this.nodes) {
      if ((isElement(parent) || isDocument(parent)) && 'children' in parent) {
        for (let i = nodesToPrepend.length - 1; i >= 0; i--) {
          const clone = this.cloneNode(nodesToPrepend[i]!);
          clone.parent = parent;
          parent.children.unshift(clone);
        }
      }
    }
    
    return this;
  }

  /**
   * Remove nodes from their parents
   */
  remove(): Stml {
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0) {
            parent.children.splice(index, 1);
          }
        }
      }
    }
    
    return this;
  }

  /**
   * Empty all child nodes
   */
  empty(): Stml {
    for (const node of this.nodes) {
      if ((isElement(node) || isDocument(node)) && 'children' in node) {
        node.children = [];
      }
    }
    
    return this;
  }

  /**
   * Replace nodes with new content
   */
  replaceWith(content: string | AnyStmlNode | AnyStmlNode[] | Stml): Stml {
    const replacement = this.parseContent(content);
    
    for (const node of this.nodes) {
      if (node.parent && (isElement(node.parent) || isDocument(node.parent))) {
        const parent = node.parent;
        if ('children' in parent) {
          const index = parent.children.indexOf(node);
          if (index >= 0) {
            // Remove the old node and insert replacements
            parent.children.splice(index, 1, ...replacement.map(n => {
              const clone = this.cloneNode(n);
              clone.parent = parent;
              return clone;
            }));
          }
        }
      }
    }
    
    return this;
  }

  /**
   * Clone nodes
   */
  clone(): Stml {
    return new Stml(this.nodes.map(node => this.cloneNode(node)));
  }

  /**
   * Convert to STML string
   */
  toString(): string {
    return this.nodes.map(node => toStmlString(node)).join('\n');
  }

  /**
   * Format as pretty-printed STML (alias for format)
   */
  format(options?: Partial<import('./formatter').FormatOptions>): string {
    const { formatStml } = require('./formatter');
    return this.nodes.map(node => formatStml(node, options)).join('\n');
  }

  /**
   * Format as pretty-printed STML
   */
  formatStml(options?: Partial<import('./formatter').FormatOptions>): string {
    return this.format(options);
  }

  /**
   * Format as pretty-printed XML
   */
  formatXml(options?: Partial<import('./formatter').FormatOptions>): string {
    const { formatXml } = require('./formatter');
    return this.nodes.map(node => formatXml(node, options)).join('\n');
  }

  /**
   * Get the original markup for the selected nodes
   */
  originalMarkup(): string | undefined {
    const { originalMarkup } = require('./utils');
    if (this.nodes.length === 0) return undefined;
    
    // For multiple nodes, concatenate their original markup
    const markups = this.nodes.map(node => originalMarkup(node)).filter(m => m !== undefined);
    return markups.length > 0 ? markups.join('') : undefined;
  }

  /**
   * Pretty print with default settings
   */
  prettyPrint(mode: 'stml' | 'xml' = 'stml'): string {
    const { prettyPrint } = require('./formatter');
    return this.nodes.map(node => prettyPrint(node, mode)).join('\n');
  }

  /**
   * Expand all transclusions in the document
   */
  expandTransclusions(options?: import('./transclusion').TransclusionOptions): Stml {
    const { expandTransclusions } = require('./transclusion');
    const expanded = this.nodes.map(node => expandTransclusions(node, options));
    return new Stml(expanded);
  }

  /**
   * Check if document contains transclusions
   */
  hasTransclusions(): boolean {
    const { hasTransclusions } = require('./transclusion');
    return this.nodes.some(node => hasTransclusions(node));
  }

  /**
   * Get expanded STML string with transclusions resolved
   */
  toExpandedString(options?: import('./transclusion').TransclusionOptions): string {
    const expanded = this.expandTransclusions(options);
    return expanded.toString();
  }

  /**
   * Get the root element
   */
  root(): Stml {
    const roots: AnyStmlNode[] = [];
    
    for (const node of this.nodes) {
      if (isDocument(node) && node.rootElement) {
        if (!roots.includes(node.rootElement)) {
          roots.push(node.rootElement);
        }
      } else {
        // Find the root by traversing up
        let current: AnyStmlNode | undefined = node;
        while (current?.parent && current.parent.type !== NodeType.Document) {
          current = current.parent;
        }
        if (current && !roots.includes(current)) {
          roots.push(current);
        }
      }
    }
    
    return new Stml(roots);
  }

  /**
   * Get the document node
   */
  document(): Stml {
    const docs: DocumentNode[] = [];
    
    for (const node of this.nodes) {
      if (isDocument(node)) {
        if (!docs.includes(node)) {
          docs.push(node);
        }
      } else {
        // Find document by traversing up
        let current: AnyStmlNode | undefined = node;
        while (current?.parent) {
          current = current.parent;
        }
        if (isDocument(current) && !docs.includes(current)) {
          docs.push(current);
        }
      }
    }
    
    return new Stml(docs);
  }

  /**
   * Get the outer HTML/STML of the first matched element
   */
  outerHTML(): string {
    if (this.nodes.length === 0) return '';
    return getOuterStml(this.nodes[0]!);
  }

  outerStml(): string {
    return this.outerHTML();
  }

  outerXml(): string {
    if (this.nodes.length === 0) return '';
    return getOuterXml(this.nodes[0]!);
  }

  /**
   * Get the inner HTML/STML of the first matched element
   */
  innerHTML(): string {
    if (this.nodes.length === 0) return '';
    return getInnerStml(this.nodes[0]!);
  }

  innerStml(): string {
    return this.innerHTML();
  }

  innerXml(): string {
    if (this.nodes.length === 0) return '';
    return getInnerXml(this.nodes[0]!);
  }

  /**
   * Set the inner HTML/STML of all matched elements
   */
  html(content?: string): Stml | string {
    if (content === undefined) {
      // Getter
      return this.innerHTML();
    }
    
    // Setter
    const parsed = this.parseContent(content);
    
    for (const node of this.nodes) {
      if (isElement(node) || isDocument(node)) {
        // Clear existing children
        node.children = [];
        
        // Add new children
        for (const newChild of parsed) {
          const clone = this.cloneNode(newChild);
          clone.parent = node;
          node.children.push(clone);
        }
      }
    }
    
    return this;
  }

  /**
   * Get if the first element has raw content (! suffix)
   */
  get isRawContent(): boolean {
    if (this.nodes.length === 0) return false;
    const node = this.nodes[0];
    if (!node) return false;
    return isElement(node) && node.isRawContent === true;
  }

  /**
   * Get access to the underlying node (for advanced use)
   */
  get node(): AnyStmlNode | undefined {
    return this.nodes[0];
  }

  // Helper methods

  private parseContent(content: string | AnyStmlNode | AnyStmlNode[] | Stml): AnyStmlNode[] {
    if (typeof content === 'string') {
      const parser = new StmlParser(content);
      const doc = parser.parse();
      return doc.rootElement ? [doc.rootElement] : doc.children;
    } else if (content instanceof Stml) {
      return content.nodes;
    } else if (Array.isArray(content)) {
      return content;
    } else {
      return [content];
    }
  }

  private cloneNode(node: AnyStmlNode): AnyStmlNode {
    // Deep clone a node
    const clone: any = { ...node, parent: undefined };
    
    if ('children' in node) {
      clone.children = node.children.map(child => {
        const childClone = this.cloneNode(child);
        childClone.parent = clone;
        return childClone;
      });
    }
    
    if ('attributes' in node && node.attributes instanceof Map) {
      clone.attributes = new Map(node.attributes);
    }
    
    return clone;
  }
}

/**
 * Create a new STML instance
 */
export function stml(input: string | AnyStmlNode | AnyStmlNode[] | Stml): Stml {
  return new Stml(input);
}

// Convenience function similar to jQuery's $
export const S = stml;