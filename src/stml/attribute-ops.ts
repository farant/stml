/**
 * Attribute operations for STML
 * Handles attribute management, classes, and labels
 */

import type { AnyStmlNode, ElementNode } from '../types';
import { isElement } from '../utils';

export class AttributeOperations {
  /**
   * Get or set attributes
   */
  static attr(
    nodes: AnyStmlNode[],
    name?: string,
    value?: string
  ): string | undefined | void {
    if (name === undefined) {
      // Get all attributes of first element
      const firstElement = nodes.find(isElement);
      if (!firstElement) return undefined;
      return Object.fromEntries(firstElement.attributes) as any;
    }
    
    if (value === undefined) {
      // Get specific attribute
      const firstElement = nodes.find(isElement);
      return firstElement?.attributes.get(name);
    }
    
    // Set attribute on all elements
    for (const node of nodes) {
      if (isElement(node)) {
        node.attributes.set(name, value);
      }
    }
  }

  /**
   * Remove attributes
   */
  static removeAttr(nodes: AnyStmlNode[], name: string): void {
    for (const node of nodes) {
      if (isElement(node)) {
        node.attributes.delete(name);
      }
    }
  }

  /**
   * Add class (using labels attribute)
   */
  static addClass(nodes: AnyStmlNode[], className: string): void {
    for (const node of nodes) {
      if (isElement(node)) {
        const labels = node.attributes.get('labels') || '';
        const classes = new Set(labels.split(/\s+/).filter(Boolean));
        classes.add(className);
        node.attributes.set('labels', Array.from(classes).join(' '));
      }
    }
  }

  /**
   * Remove class (from labels attribute)
   */
  static removeClass(nodes: AnyStmlNode[], className: string): void {
    for (const node of nodes) {
      if (isElement(node)) {
        const labels = node.attributes.get('labels') || '';
        const classes = new Set(labels.split(/\s+/).filter(Boolean));
        classes.delete(className);
        
        if (classes.size > 0) {
          node.attributes.set('labels', Array.from(classes).join(' '));
        } else {
          node.attributes.delete('labels');
        }
      }
    }
  }

  /**
   * Toggle class
   */
  static toggleClass(nodes: AnyStmlNode[], className: string): void {
    for (const node of nodes) {
      if (isElement(node)) {
        if (AttributeOperations.hasClass([node], className)) {
          AttributeOperations.removeClass([node], className);
        } else {
          AttributeOperations.addClass([node], className);
        }
      }
    }
  }

  /**
   * Check if has class
   */
  static hasClass(nodes: AnyStmlNode[], className: string): boolean {
    for (const node of nodes) {
      if (isElement(node)) {
        const labels = node.attributes.get('labels') || '';
        const classes = new Set(labels.split(/\s+/).filter(Boolean));
        if (classes.has(className)) return true;
      }
    }
    return false;
  }

  /**
   * Get all attributes as object
   */
  static attributes(nodes: AnyStmlNode[]): Record<string, string> {
    const firstElement = nodes.find(isElement);
    if (!firstElement) return {};
    return Object.fromEntries(firstElement.attributes);
  }
}