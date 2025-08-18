import { NodeType } from './types';
import type {
  AnyStmlNode,
  DocumentNode,
  ElementNode,
  TextNode
} from './types';

export function isElement(node: AnyStmlNode): node is ElementNode {
  return node.type === NodeType.Element;
}

export function isText(node: AnyStmlNode): node is TextNode {
  return node.type === NodeType.Text;
}

export function isDocument(node: AnyStmlNode): node is DocumentNode {
  return node.type === NodeType.Document;
}

/**
 * Returns the exact original markup for a node from the source string.
 * Requires that the node was parsed with position tracking enabled.
 * 
 * @param node - The STML node to get original markup for
 * @param originalInput - Optional: the original input string. If not provided,
 *                        will try to find it from the document node
 * @returns The exact original markup string, or undefined if position info is missing
 */
export function originalMarkup(node: AnyStmlNode, originalInput?: string): string | undefined {
  if (!node.position || node.position.start === undefined || node.position.end === undefined) {
    return undefined;
  }
  
  // If no input provided, try to find it from the document
  if (!originalInput) {
    // Walk up to find document node
    let current: AnyStmlNode | undefined = node;
    while (current && current.type !== NodeType.Document) {
      current = current.parent;
    }
    
    if (current && (current as any).__originalInput) {
      originalInput = (current as any).__originalInput;
    } else {
      return undefined;
    }
  }
  
  return originalInput ? originalInput.substring(node.position.start, node.position.end) : undefined;
}

export function getElementsByTagName(node: AnyStmlNode, tagName: string): ElementNode[] {
  const results: ElementNode[] = [];
  
  function traverse(current: AnyStmlNode) {
    if (isElement(current)) {
      if (current.tagName === tagName) {
        results.push(current);
      }
      current.children.forEach(traverse);
    } else if (isDocument(current)) {
      current.children.forEach(traverse);
    }
  }
  
  traverse(node);
  return results;
}

export function getElementById(node: AnyStmlNode, id: string): ElementNode | null {
  if (isElement(node)) {
    // Check regular id attribute
    if (node.attributes.get('id') === id) {
      return node;
    }
    
    // For fragments, also check the fragmentId
    if (node.isFragment && node.fragmentId === id) {
      return node;
    }
    
    for (const child of node.children) {
      const found = getElementById(child, id);
      if (found) return found;
    }
  } else if (isDocument(node)) {
    for (const child of node.children) {
      const found = getElementById(child, id);
      if (found) return found;
    }
  }
  
  return null;
}

export function getTextContent(node: AnyStmlNode): string {
  if (isText(node)) {
    return node.content;
  }
  
  if (isElement(node) || isDocument(node)) {
    return node.children.map(getTextContent).join('');
  }
  
  // For transclusion nodes, try to get the content from the referenced fragment
  if (node.type === NodeType.Transclusion) {
    // Find the document root
    let root = node.parent;
    while (root && root.type !== NodeType.Document) {
      root = root.parent;
    }
    
    if (root && root.type === NodeType.Document) {
      // Look for the fragment with matching selector
      const selector = node.selector;
      const fragment = findFragmentById(root, selector);
      if (fragment) {
        // Return the text content of the fragment
        return getTextContent(fragment);
      }
    }
  }
  
  return '';
}

// Helper to find a fragment by ID selector
function findFragmentById(node: AnyStmlNode, selector: string): ElementNode | null {
  if (node.type === NodeType.Element) {
    // Check if this is the fragment we're looking for
    if (node.isFragment && selector.startsWith('#')) {
      const id = selector.substring(1);
      if (node.fragmentId === id || (id === '' && node.fragmentId === undefined)) {
        return node;
      }
    }
    
    // Recursively search children
    for (const child of node.children) {
      const found = findFragmentById(child, selector);
      if (found) return found;
    }
  } else if (node.type === NodeType.Document) {
    // Search document children
    for (const child of node.children) {
      const found = findFragmentById(child, selector);
      if (found) return found;
    }
  }
  
  return null;
}

export function toStmlString(node: AnyStmlNode, indent: number = 0): string {
  return serializeNode(node, indent, 'stml');
}

export function toXmlString(node: AnyStmlNode, indent: number = 0): string {
  return serializeNode(node, indent, 'xml');
}

/**
 * Get the outer HTML/STML of a node (includes the node itself)
 */
export function getOuterStml(node: AnyStmlNode): string {
  return toStmlString(node, 0);
}

export function getOuterXml(node: AnyStmlNode): string {
  return toXmlString(node, 0);
}

/**
 * Get the inner HTML/STML of a node (only its children)
 */
export function getInnerStml(node: AnyStmlNode): string {
  if (!('children' in node)) {
    return '';
  }
  
  const elementNode = node as ElementNode | DocumentNode;
  return elementNode.children
    .map(child => toStmlString(child, 0))
    .join('');
}

export function getInnerXml(node: AnyStmlNode): string {
  if (!('children' in node)) {
    return '';
  }
  
  const elementNode = node as ElementNode | DocumentNode;
  return elementNode.children
    .map(child => toXmlString(child, 0))
    .join('');
}

/**
 * Helper to serialize children of a node, skipping those consumed by capture operators
 */
function serializeChildren(node: { children: AnyStmlNode[] }, indent: number, mode: 'stml' | 'xml', joinStr: string = '\n'): string {
  const serialized: string[] = [];
  let skipNext = false;
  
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    
    if (skipNext) {
      skipNext = false;
      continue;
    }
    
    // Check if this is a capture element that will consume the next sibling
    if (child?.type === NodeType.Element) {
      const element = child as ElementNode;
      if ((element.captureDirection === 'forward' || element.captureDirection === 'sandwich') && 
          element.children.length === 0 &&
          i < node.children.length - 1) {
        const nextSibling = node.children[i + 1];
        if (nextSibling?.type === NodeType.Text) {
          // This capture element will include the next text sibling, so skip it
          skipNext = true;
        }
      }
    }
    
    if (child) {
      serialized.push(serializeNode(child, indent, mode));
    }
  }
  
  return serialized.join(joinStr);
}

function serializeNode(node: AnyStmlNode, indent: number, mode: 'stml' | 'xml'): string {
  const spaces = '  '.repeat(indent);
  
  switch (node.type) {
    case NodeType.Document:
      return serializeChildren(node, indent, mode);
    
    case NodeType.Transclusion:
      // Serialize as transclusion tag (not expanded)
      return `${spaces}<<${node.selector}>>`;
      
    case NodeType.Element:
      // Handle capture operators in STML mode
      if (mode === 'stml' && node.captureDirection && node.captureDirection !== 'none') {
        return serializeCaptureElement(node, indent, mode);
      }
      
      const attrs = Array.from(node.attributes.entries())
        .map(([key, value]) => {
          // Handle boolean attributes
          if (value === 'true' && mode === 'stml') {
            return key;
          }
          return `${key}="${escapeStml(value)}"`;
        })
        .join(' ');
      
      // Handle fragment tags specially
      if (node.isFragment) {
        if (mode === 'xml') {
          // In XML mode, use stml:fragment with id attribute
          const xmlTag = 'stml:fragment';
          let xmlAttrs = attrs;
          if (node.fragmentId) {
            // Add id as a regular attribute in XML mode
            const idAttr = `id="${node.fragmentId}"`;
            xmlAttrs = xmlAttrs ? `${idAttr} ${xmlAttrs}` : idAttr;
          }
          
          if (node.children.length === 0) {
            return `${spaces}<${xmlTag}${xmlAttrs ? ' ' + xmlAttrs : ''}/>`;
          }
          
          const hasTextOnly = node.children.every(child => child.type === NodeType.Text);
          
          if (hasTextOnly) {
            const content = node.children.map(child => serializeNode(child, 0, mode)).join('');
            return `${spaces}<${xmlTag}${xmlAttrs ? ' ' + xmlAttrs : ''}>${content}</${xmlTag}>`;
          }
          
          const children = serializeChildren(node, indent + 1, mode);
          
          return `${spaces}<${xmlTag}${xmlAttrs ? ' ' + xmlAttrs : ''}>\n${children}\n${spaces}</${xmlTag}>`;
        } else {
          // STML mode - use fragment syntax
          const fragmentTag = node.fragmentId ? `#${node.fragmentId}` : '#';
          
          if (node.children.length === 0) {
            return `${spaces}<${fragmentTag}${attrs ? ' ' + attrs : ''}/>`;
          }
          
          const hasTextOnly = node.children.every(child => child.type === NodeType.Text);
          
          if (hasTextOnly) {
            const content = node.children.map(child => serializeNode(child, 0, mode)).join('');
            return `${spaces}<${fragmentTag}${attrs ? ' ' + attrs : ''}>${content}</#>`;
          }
          
          const children = serializeChildren(node, indent + 1, mode);
          
          return `${spaces}<${fragmentTag}${attrs ? ' ' + attrs : ''}>\n${children}\n${spaces}</#>`;
        }
      }
      
      // Handle raw content tags
      const openTag = mode === 'xml' && node.isRawContent
        ? `${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}`
        : `${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}${node.isRawContent && mode === 'stml' ? '!' : ''}`;
      
      if (node.children.length === 0) {
        // In XML mode with raw content tags, don't self-close (might have had empty CDATA)
        if (mode === 'xml' && node.isRawContent) {
          return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}></${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}>`;
        }
        return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}/>`;
      }
      
      const hasTextOnly = node.children.every(child => child.type === NodeType.Text);
      
      if (hasTextOnly) {
        let content = node.children.map(child => serializeNode(child, 0, mode)).join('');
        
        // In XML mode, wrap raw content in CDATA
        if (mode === 'xml' && node.isRawContent && content) {
          content = `<![CDATA[${content}]]>`;
        }
        
        return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}>${content}</${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}>`;
      }
      
      const children = serializeChildren(node, indent + 1, mode);
      
      return `${spaces}<${openTag}${attrs ? ' ' + attrs : ''}>\n${children}\n${spaces}</${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}>`;
      
    case NodeType.Text:
      // Don't escape if parent is raw content
      // (it will be wrapped in CDATA in XML mode, preserved as-is in STML mode)
      const parent = node.parent as ElementNode | undefined;
      const shouldEscape = !parent?.isRawContent;
      const text = shouldEscape ? escapeStml(node.content) : node.content;
      return indent === 0 ? text : spaces + text;
      
    case NodeType.Comment:
      return `${spaces}<!--${node.content}-->`;
      
    case NodeType.ProcessingInstruction:
      return `${spaces}<?${node.target}${node.data ? ' ' + node.data : ''}?>`;
      
    case NodeType.DocType:
      return `${spaces}<!DOCTYPE ${node.declaration}>`;
      
    default:
      return '';
  }
}

export function escapeStml(text: string): string {
  // STML no longer uses character entities
  // Raw content tags (!) and transclusion handle special characters
  return text;
}

export function unescapeStml(text: string): string {
  // STML no longer uses character entities
  // Raw content tags (!) and transclusion handle special characters
  return text;
}

/**
 * Serialize an element with capture operator syntax
 */
function serializeCaptureElement(node: ElementNode, indent: number = 0, mode: 'stml' | 'xml' = 'stml'): string {
  const spaces = '  '.repeat(indent);
  const tagName = `${node.namespacePrefix ? node.namespacePrefix + ':' : ''}${node.tagName}${node.isRawContent ? '!' : ''}`;
  const attrs = Array.from(node.attributes.entries())
    .map(([key, value]) => {
      if (value === 'true' && mode === 'stml') {
        return key;
      }
      return `${key}="${escapeStml(value)}"`;
    })
    .join(' ');
  const attrStr = attrs ? ' ' + attrs : '';
  
  // Get capture operators based on direction and count
  const captureCount = node.captureCount || 1;
  
  switch (node.captureDirection) {
    case 'forward': {
      const captureOp = '('.repeat(captureCount);
      
      // For forward capture with no children, check if we need to include the next sibling
      if (node.children.length === 0) {
        // Check if there's a text sibling immediately after (when preserveCaptureOperators is true)
        const parent = node.parent;
        if (parent && 'children' in parent) {
          const nodeIndex = parent.children.indexOf(node);
          if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
            const nextSibling = parent.children[nodeIndex + 1];
            // If the next sibling is text, include it inline
            if (nextSibling && nextSibling.type === NodeType.Text) {
              return `${spaces}<${tagName}${attrStr} ${captureOp}>${(nextSibling as any).content}`;
            }
          }
        }
        return `${spaces}<${tagName}${attrStr} ${captureOp}>`;
      }
      
      // For forward capture with children, serialize children inline if text-only
      const hasTextOnly = node.children.every(child => child.type === NodeType.Text);
      if (hasTextOnly) {
        const content = node.children.map(child => serializeNode(child, 0, mode)).join('');
        return `${spaces}<${tagName}${attrStr} ${captureOp}>${content}`;
      }
      
      // Otherwise serialize with line breaks
      const children = node.children
        .map(child => serializeNode(child, indent + 1, mode))
        .join('\n');
      return `${spaces}<${tagName}${attrStr} ${captureOp}>\n${children}`;
    }
    
    case 'backward': {
      const captureOp = ')'.repeat(captureCount);
      // Backward capture: <) tag >
      return `${spaces}<${captureOp} ${tagName}${attrStr}>`;
    }
    
    case 'sandwich': {
      // Sandwich capture: <= tag =>
      
      // Check for no children but a text sibling (when preserveCaptureOperators is true)
      if (node.children.length === 0) {
        const parent = node.parent;
        if (parent && 'children' in parent) {
          const nodeIndex = parent.children.indexOf(node);
          if (nodeIndex >= 0 && nodeIndex < parent.children.length - 1) {
            const nextSibling = parent.children[nodeIndex + 1];
            // If the next sibling is text, include it inline
            if (nextSibling && nextSibling.type === NodeType.Text) {
              return `${spaces}<= ${tagName}${attrStr} =>${(nextSibling as any).content}`;
            }
          }
        }
        return `${spaces}<= ${tagName}${attrStr} =>`;
      }
      
      const hasTextOnly = node.children.every(child => child.type === NodeType.Text);
      if (hasTextOnly) {
        const content = node.children.map(child => serializeNode(child, 0, mode)).join('');
        return `${spaces}<= ${tagName}${attrStr} =>${content}`;
      }
      
      const children = node.children
        .map(child => serializeNode(child, indent + 1, mode))
        .join('\n');
      return `${spaces}<= ${tagName}${attrStr} =>\n${children}`;
    }
    
    default:
      // Should not reach here
      return '';
  }
}

export function validateStml(stml: string): { valid: boolean; error?: string } {
  try {
    const { StmlParser } = require('./parser');
    const parser = new StmlParser(stml);
    parser.parse();
    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}