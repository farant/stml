import type { AnyStmlNode } from '../types';
import { isElement } from '../utils';

/**
 * Attribute operations for STML elements
 */
export class AttributeOperations {
  /**
   * Get attribute value from first element
   */
  static getAttr(nodes: AnyStmlNode[], name: string): string | undefined {
    const firstElement = nodes.find(isElement);
    return firstElement?.attributes.get(name);
  }

  /**
   * Set attributes on all elements
   */
  static setAttr(nodes: AnyStmlNode[], name: string, value: string): void {
    for (const node of nodes) {
      if (isElement(node)) {
        node.attributes.set(name, value);
      }
    }
  }

  /**
   * Set multiple attributes on all elements
   */
  static setAttrs(nodes: AnyStmlNode[], attributes: Record<string, string>): void {
    for (const node of nodes) {
      if (isElement(node)) {
        for (const [key, val] of Object.entries(attributes)) {
          node.attributes.set(key, val);
        }
      }
    }
  }

  /**
   * Remove an attribute from all elements
   */
  static removeAttr(nodes: AnyStmlNode[], name: string): void {
    for (const node of nodes) {
      if (isElement(node)) {
        node.attributes.delete(name);
      }
    }
  }

  /**
   * Check if any element has an attribute
   */
  static hasAttr(nodes: AnyStmlNode[], name: string): boolean {
    return nodes.some(node => 
      isElement(node) && node.attributes.has(name)
    );
  }

  /**
   * Get all attributes of the first element as an object
   */
  static attributes(nodes: AnyStmlNode[]): Record<string, string> {
    const firstElement = nodes.find(isElement);
    if (!firstElement) return {};
    return Object.fromEntries(firstElement.attributes);
  }

  /**
   * Add a class (using labels attribute)
   */
  static addClass(nodes: AnyStmlNode[], className: string): void {
    for (const node of nodes) {
      if (isElement(node)) {
        const current = node.attributes.get('labels') || '';
        const classes = current.split(/\s+/).filter(Boolean);
        if (!classes.includes(className)) {
          classes.push(className);
          node.attributes.set('labels', classes.join(' '));
        }
      }
    }
  }

  /**
   * Remove a class (from labels attribute)
   */
  static removeClass(nodes: AnyStmlNode[], className: string): void {
    for (const node of nodes) {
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
  }

  /**
   * Toggle a class
   */
  static toggleClass(nodes: AnyStmlNode[], className: string): void {
    for (const node of nodes) {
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
  }

  /**
   * Check if any element has a class
   */
  static hasClass(nodes: AnyStmlNode[], className: string): boolean {
    return nodes.some(node => {
      if (!isElement(node)) return false;
      const labels = node.attributes.get('labels') || '';
      const classes = labels.split(/\s+/);
      return classes.includes(className);
    });
  }
}