import type { AnyStmlNode, DocumentNode, TextNode } from './types';
import { NodeType } from './types';
import { StmlParser } from './parser';
import { toStmlString } from './utils';

// Import all operations
import { QueryOperations } from './operations/query-ops';
import { TraversalOperations } from './operations/traversal-ops';
import { AttributeOperations } from './operations/attribute-ops';
import { MutationOperations } from './operations/mutation-ops';
import { ContentOperations } from './operations/content-ops';

/**
 * STML - A fluent, jQuery-like API for working with STML documents
 * 
 * This is a thin facade that delegates to specialized operation modules.
 * The fluent API is maintained while keeping the code organized and testable.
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

  // ============= Core Properties =============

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

  // ============= Query Operations =============

  /**
   * Find elements matching a CSS selector
   */
  find(selector: string): Stml {
    return new Stml(QueryOperations.find(this.nodes, selector));
  }

  /**
   * Filter current elements by selector
   */
  filter(selector: string | ((node: AnyStmlNode, index: number) => boolean)): Stml {
    return new Stml(QueryOperations.filter(this.nodes, selector));
  }

  /**
   * Filter to only element nodes
   */
  elements(): Stml {
    return new Stml(QueryOperations.elements(this.nodes));
  }

  /**
   * Check if any element matches a selector
   */
  is(selector: string): boolean {
    return QueryOperations.is(this.nodes, selector);
  }

  /**
   * Find the closest ancestor matching a selector
   */
  closest(selector: string): Stml {
    return new Stml(QueryOperations.closest(this.nodes, selector));
  }

  // ============= Traversal Operations =============

  /**
   * Get the parent of each element
   */
  parent(): Stml {
    return new Stml(TraversalOperations.parent(this.nodes));
  }

  /**
   * Get all parents up to the document
   */
  parents(selector?: string): Stml {
    return new Stml(TraversalOperations.parents(this.nodes, selector));
  }

  /**
   * Get the children of each element
   */
  children(selector?: string): Stml {
    return new Stml(TraversalOperations.children(this.nodes, selector));
  }

  /**
   * Get the next sibling of each element
   */
  next(selector?: string): Stml {
    return new Stml(TraversalOperations.next(this.nodes, selector));
  }

  /**
   * Get the previous sibling of each element
   */
  prev(selector?: string): Stml {
    return new Stml(TraversalOperations.prev(this.nodes, selector));
  }

  /**
   * Get all siblings of each element
   */
  siblings(selector?: string): Stml {
    return new Stml(TraversalOperations.siblings(this.nodes, selector));
  }

  // ============= Attribute Operations =============

  /**
   * Get or set attributes
   */
  attr(name: string): string | undefined;
  attr(name: string, value: string): Stml;
  attr(attributes: Record<string, string>): Stml;
  attr(name: string | Record<string, string>, value?: string): string | undefined | Stml {
    if (typeof name === 'string' && value === undefined) {
      // Get attribute
      return AttributeOperations.getAttr(this.nodes, name);
    }
    
    // Set attributes
    if (typeof name === 'string') {
      AttributeOperations.setAttr(this.nodes, name, value!);
    } else {
      AttributeOperations.setAttrs(this.nodes, name);
    }
    
    return this;
  }

  /**
   * Remove an attribute
   */
  removeAttr(name: string): Stml {
    AttributeOperations.removeAttr(this.nodes, name);
    return this;
  }

  /**
   * Check if element has an attribute
   */
  hasAttr(name: string): boolean {
    return AttributeOperations.hasAttr(this.nodes, name);
  }

  /**
   * Get all attributes of the first element as an object
   */
  attributes(): Record<string, string> {
    return AttributeOperations.attributes(this.nodes);
  }

  /**
   * Add a class (using labels attribute)
   */
  addClass(className: string): Stml {
    AttributeOperations.addClass(this.nodes, className);
    return this;
  }

  /**
   * Remove a class (from labels attribute)
   */
  removeClass(className: string): Stml {
    AttributeOperations.removeClass(this.nodes, className);
    return this;
  }

  /**
   * Toggle a class
   */
  toggleClass(className: string): Stml {
    AttributeOperations.toggleClass(this.nodes, className);
    return this;
  }

  /**
   * Check if element has a class
   */
  hasClass(className: string): boolean {
    return AttributeOperations.hasClass(this.nodes, className);
  }

  // ============= Mutation Operations =============

  /**
   * Append child nodes
   */
  append(content: string | AnyStmlNode | AnyStmlNode[] | Stml): Stml {
    const actualContent = content instanceof Stml ? content.nodes : content;
    MutationOperations.append(
      this.nodes, 
      actualContent,
      (c) => this.parseContent(c),
      (n) => this.cloneNode(n)
    );
    return this;
  }

  /**
   * Prepend child nodes
   */
  prepend(content: string | AnyStmlNode | AnyStmlNode[] | Stml): Stml {
    const actualContent = content instanceof Stml ? content.nodes : content;
    MutationOperations.prepend(
      this.nodes, 
      actualContent,
      (c) => this.parseContent(c),
      (n) => this.cloneNode(n)
    );
    return this;
  }

  /**
   * Remove nodes from their parents
   */
  remove(): Stml {
    MutationOperations.remove(this.nodes);
    return this;
  }

  /**
   * Empty all child nodes
   */
  empty(): Stml {
    MutationOperations.empty(this.nodes);
    return this;
  }

  /**
   * Replace nodes with new content
   */
  replaceWith(content: string | AnyStmlNode | AnyStmlNode[] | Stml): Stml {
    const actualContent = content instanceof Stml ? content.nodes : content;
    MutationOperations.replaceWith(
      this.nodes,
      actualContent,
      (c) => this.parseContent(c),
      (n) => this.cloneNode(n)
    );
    return this;
  }

  /**
   * Clone nodes
   */
  clone(): Stml {
    return new Stml(this.nodes.map(node => this.cloneNode(node)));
  }

  // ============= Content Operations =============

  /**
   * Get or set text content
   */
  text(): string;
  text(content: string): Stml;
  text(content?: string): string | Stml {
    if (content === undefined) {
      // Get text
      return ContentOperations.getText(this.nodes);
    }
    
    // Set text
    ContentOperations.setText(this.nodes, content);
    return this;
  }

  /**
   * Get the tag name of the first element
   */
  tagName(): string | undefined {
    return ContentOperations.tagName(this.nodes);
  }

  /**
   * Get the outer HTML/STML of the first matched element
   */
  outerHTML(): string {
    return ContentOperations.outerHTML(this.nodes);
  }

  outerStml(): string {
    return ContentOperations.outerStml(this.nodes);
  }

  outerXml(): string {
    return ContentOperations.outerXml(this.nodes);
  }

  /**
   * Get the inner HTML/STML of the first matched element
   */
  innerHTML(): string {
    return ContentOperations.innerHTML(this.nodes);
  }

  innerStml(): string {
    return ContentOperations.innerStml(this.nodes);
  }

  innerXml(): string {
    return ContentOperations.innerXml(this.nodes);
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
    ContentOperations.setInnerHTML(
      this.nodes,
      content,
      (c) => this.parseContent(c),
      (n) => this.cloneNode(n)
    );
    
    return this;
  }

  /**
   * Get the root element
   */
  root(): Stml {
    return new Stml(ContentOperations.root(this.nodes));
  }

  /**
   * Get the document node
   */
  document(): Stml {
    return new Stml(ContentOperations.document(this.nodes));
  }

  /**
   * Get if the first element has raw content (! suffix)
   */
  get isRawContent(): boolean {
    return ContentOperations.isRawContent(this.nodes);
  }

  /**
   * Get access to the underlying node (for advanced use)
   */
  get node(): AnyStmlNode | undefined {
    return this.nodes[0];
  }

  // ============= Utility Operations =============

  /**
   * Check if collection has any nodes
   */
  hasNodes(): boolean {
    return this.nodes.length > 0;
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

  // ============= Formatting Operations =============

  /**
   * Convert to STML string
   */
  toString(): string {
    return this.nodes.map(node => toStmlString(node)).join('\n');
  }

  /**
   * Format as pretty-printed STML
   */
  format(options?: Partial<import('./formatter').FormatOptions>): string {
    const { formatStml } = require('./formatter');
    return this.nodes.map(node => formatStml(node, options)).join('\n');
  }

  /**
   * Format as pretty-printed XML
   */
  formatXml(options?: Partial<import('./formatter').FormatOptions>): string {
    const { formatXml } = require('./formatter');
    return this.nodes.map(node => formatXml(node, options)).join('\n');
  }

  /**
   * Pretty print with default settings
   */
  prettyPrint(mode: 'stml' | 'xml' = 'stml'): string {
    const { prettyPrint } = require('./formatter');
    return this.nodes.map(node => prettyPrint(node, mode)).join('\n');
  }

  // ============= Transclusion Operations =============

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

  // ============= Private Helper Methods =============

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
    return MutationOperations.cloneNode(node);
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