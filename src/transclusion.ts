import { NodeType } from './types';
import type { AnyStmlNode, DocumentNode, ElementNode, TransclusionNode } from './types';
import { querySelectorAll } from './query';
import { getInnerStml, getOuterStml, getOuterXml } from './utils';
import { 
  getFileContext, 
  parseFileTransclusionSelector, 
  loadTransclusionFileSync 
} from './file-parser';
import type { FileContext } from './file-parser';

export interface TransclusionOptions {
  maxDepth?: number;  // Maximum recursion depth to prevent infinite loops
  visited?: Set<string>;  // Track visited selectors to detect cycles
  mode?: 'stml' | 'xml';  // Output mode for serialization
  fileContext?: FileContext;  // File context for resolving file-based transclusions
}

/**
 * Resolve a transclusion node by finding matching content and returning it
 */
export function resolveTransclusion(
  node: TransclusionNode,
  root: AnyStmlNode,
  options: TransclusionOptions = {}
): string {
  const { maxDepth = 10, visited = new Set(), mode = 'stml' } = options;
  
  // Check for circular references
  if (visited.has(node.selector)) {
    return `<!-- Circular transclusion detected: ${node.selector} -->`;
  }
  
  // Check depth limit
  if (visited.size >= maxDepth) {
    return `<!-- Maximum transclusion depth reached -->`;
  }
  
  // Parse the selector to check for file reference
  const { filePath, innerSelector } = parseFileTransclusionSelector(node.selector);
  
  // If this is a file-based transclusion
  if (filePath) {
    // Get file context from the document (if not provided in options)
    let fileContext = options.fileContext;
    if (!fileContext) {
      // Try to get from document
      const doc = findDocumentRoot(root);
      if (doc) {
        fileContext = getFileContext(doc);
      }
    }
    
    if (!fileContext) {
      return `<!-- File transclusion requires file context: ${node.selector} -->`;
    }
    
    // Check for circular file references
    const fileVisitKey = `file:${filePath}`;
    if (visited.has(fileVisitKey)) {
      return `<!-- Circular file transclusion detected: ${filePath} -->`;
    }
    
    // Load the file
    const loadedDoc = loadTransclusionFileSync(filePath, fileContext);
    if (!loadedDoc) {
      return `<!-- Failed to load file: ${filePath} -->`;
    }
    
    // Add to visited
    const newVisited = new Set(visited);
    newVisited.add(fileVisitKey);
    
    // If there's an inner selector, apply it to the loaded document
    if (innerSelector) {
      // Create a new transclusion node with just the inner selector
      const innerNode: TransclusionNode = {
        type: NodeType.Transclusion,
        selector: innerSelector
      };
      
      // Get the file context of the loaded document
      const loadedFileContext = getFileContext(loadedDoc);
      
      return resolveTransclusion(innerNode, loadedDoc, {
        ...options,
        visited: newVisited,
        fileContext: loadedFileContext
      });
    } else {
      // No inner selector, return the entire document content
      if (loadedDoc.rootElement) {
        return resolveNodeWithTransclusions(loadedDoc.rootElement, loadedDoc, {
          ...options,
          visited: newVisited,
          fileContext: getFileContext(loadedDoc)
        });
      }
      return `<!-- Empty file: ${filePath} -->`;
    }
  }
  
  // Add current selector to visited (for non-file selectors)
  const newVisited = new Set(visited);
  newVisited.add(node.selector);
  
  // Find the document root
  const doc = findDocumentRoot(root);
  if (!doc) {
    return `<!-- Cannot find document root for transclusion -->`;
  }
  
  // Special handling for fragment selectors (only plain #id, not complex selectors starting with #)
  if (node.selector.startsWith('#') && !node.selector.includes(' ') && !node.selector.includes('[')) {
    const fragmentId = node.selector.substring(1);
    const fragments = findFragments(doc, fragmentId);
    
    if (fragments.length === 0) {
      return `<!-- Fragment not found: ${node.selector} -->`;
    }
    
    // For fragments, include only children (innerHTML)
    return fragments
      .map(fragment => {
        // Recursively resolve any transclusions in the content
        const resolvedChildren = fragment.children
          .map(child => resolveNodeWithTransclusions(child, doc, { ...options, visited: newVisited }))
          .join('');
        return resolvedChildren;
      })
      .join('');
  }
  
  // For other selectors, use CSS selector matching
  const matches = querySelectorAll(doc, node.selector);
  
  if (matches.length === 0) {
    return `<!-- No matches found for selector: ${node.selector} -->`;
  }
  
  // For non-fragment selectors, include outerHTML
  return matches
    .map(match => resolveNodeWithTransclusions(match, doc, { ...options, visited: newVisited }))
    .join('');
}

/**
 * Find the document root from any node
 */
function findDocumentRoot(node: AnyStmlNode): DocumentNode | null {
  if (node.type === NodeType.Document) {
    return node;
  }
  
  let current: AnyStmlNode | undefined = node;
  while (current && current.type !== NodeType.Document) {
    current = current.parent;
  }
  
  return current?.type === NodeType.Document ? current : null;
}

/**
 * Find fragments by ID
 */
function findFragments(node: AnyStmlNode, fragmentId: string): ElementNode[] {
  const results: ElementNode[] = [];
  
  if (node.type === NodeType.Element && node.isFragment) {
    if (fragmentId === '' || node.fragmentId === fragmentId) {
      results.push(node);
    }
  }
  
  // Recursively search children
  if ('children' in node) {
    for (const child of node.children) {
      results.push(...findFragments(child, fragmentId));
    }
  }
  
  return results;
}

/**
 * Resolve a node, handling any transclusions within it
 */
export function resolveNodeWithTransclusions(
  node: AnyStmlNode,
  root: AnyStmlNode,
  options: TransclusionOptions = {}
): string {
  const { mode = 'stml' } = options;
  
  if (node.type === NodeType.Transclusion) {
    return resolveTransclusion(node, root, options);
  }
  
  // For elements with children, we need to resolve transclusions in children  
  if (node.type === NodeType.Element) {
    // We need to properly expand the children, not just serialize them
    const expandedChildren: AnyStmlNode[] = [];
    
    for (const child of node.children) {
      if (child.type === NodeType.Transclusion) {
        // Resolve the transclusion and parse it back into nodes
        const resolved = resolveTransclusion(child, root, options);
        
        // Parse the resolved content back into nodes
        if (resolved.startsWith('<!--')) {
          // It's a comment (error message)
          expandedChildren.push({
            type: NodeType.Comment,
            content: resolved.slice(4, -3).trim(),
            parent: node
          });
        } else {
          try {
            const { StmlParser } = require('./parser');
            const parser = new StmlParser(`<temp>${resolved}</temp>`);
            const tempDoc = parser.parse();
            
            if (tempDoc.rootElement && tempDoc.rootElement.children.length > 0) {
              // Add all the parsed children
              for (const parsedChild of tempDoc.rootElement.children) {
                parsedChild.parent = node;
                expandedChildren.push(parsedChild);
              }
            }
          } catch (e) {
            // If parsing fails, keep as text
            expandedChildren.push({
              type: NodeType.Text,
              content: resolved,
              parent: node
            });
          }
        }
      } else {
        // For non-transclusion nodes, recursively resolve
        const resolvedChild = resolveNodeWithTransclusions(child, root, options);
        
        // Parse it if it's a string
        if (typeof resolvedChild === 'string') {
          try {
            const { StmlParser } = require('./parser');
            const parser = new StmlParser(`<temp>${resolvedChild}</temp>`);
            const tempDoc = parser.parse();
            
            if (tempDoc.rootElement && tempDoc.rootElement.children.length > 0) {
              for (const parsedChild of tempDoc.rootElement.children) {
                parsedChild.parent = node;
                expandedChildren.push(parsedChild);
              }
            }
          } catch (e) {
            expandedChildren.push({
              type: NodeType.Text,
              content: resolvedChild,
              parent: node
            });
          }
        } else {
          expandedChildren.push(child);
        }
      }
    }
    
    // Clone the node with expanded children
    const clonedNode: ElementNode = {
      ...node,
      children: expandedChildren
    };
    
    return mode === 'xml' ? getOuterXml(clonedNode) : getOuterStml(clonedNode);
  }
  
  // For other node types, serialize as-is
  return mode === 'xml' ? getOuterXml(node) : getOuterStml(node);
}

/**
 * Check if a node or its descendants contain transclusions
 */
export function hasTransclusions(node: AnyStmlNode): boolean {
  if (node.type === NodeType.Transclusion) {
    return true;
  }
  
  if ('children' in node) {
    return node.children.some(child => hasTransclusions(child));
  }
  
  return false;
}

/**
 * Expand all transclusions in a document
 */
export function expandTransclusions(
  node: AnyStmlNode,
  options: TransclusionOptions = {}
): AnyStmlNode {
  const { maxDepth = 10, mode = 'stml' } = options;
  
  // Find document root for resolution context
  let root: AnyStmlNode = node;
  while (root.parent && root.type !== NodeType.Document) {
    root = root.parent;
  }
  
  // Get file context if this is a document
  let fileContext = options.fileContext;
  if (!fileContext && node.type === NodeType.Document) {
    fileContext = getFileContext(node);
  }
  
  return expandNode(node, root, { 
    ...options, 
    visited: new Set(),
    fileContext 
  });
}

function expandNode(
  node: AnyStmlNode,
  root: AnyStmlNode,
  options: TransclusionOptions
): AnyStmlNode {
  if (node.type === NodeType.Transclusion) {
    // Parse the resolved content back into nodes
    const resolved = resolveTransclusion(node, root, options);
    
    // If it's a comment (error message), keep as text
    if (resolved.startsWith('<!--')) {
      return {
        type: NodeType.Comment,
        content: resolved.slice(4, -3).trim(), // Remove <!-- and -->
        parent: node.parent
      };
    }
    
    // Parse the resolved HTML back into nodes
    try {
      const { StmlParser } = require('./parser');
      const parser = new StmlParser(`<temp>${resolved}</temp>`);
      const tempDoc = parser.parse();
      
      if (tempDoc.rootElement && tempDoc.rootElement.children.length > 0) {
        // If single child, return it directly
        if (tempDoc.rootElement.children.length === 1) {
          const child = tempDoc.rootElement.children[0]!;
          child.parent = node.parent;
          return child;
        }
        
        // Multiple children - wrap in a fragment with a special flag
        // This flag indicates this fragment is just a placeholder from transclusion
        // and should be unwrapped when expanding
        const fragment = {
          type: NodeType.Element,
          tagName: '#',
          isFragment: true,
          attributes: new Map(),
          children: tempDoc.rootElement.children.map((child: AnyStmlNode) => {
            child.parent = node.parent;
            return child;
          }),
          parent: node.parent,
          __isTransclusionFragment: true  // Special flag to indicate this should be unwrapped
        } as ElementNode & { __isTransclusionFragment: boolean };
        
        return fragment;
      }
    } catch (e) {
      // If parsing fails, keep as text
    }
    
    return {
      type: NodeType.Text,
      content: resolved,
      parent: node.parent
    };
  }
  
  if ('children' in node) {
    // Recursively expand children
    const expandedChildren: AnyStmlNode[] = [];
    
    for (const child of node.children) {
      const expanded = expandNode(child, root, options);
      
      // Special handling: if the expanded node is a fragment placeholder from transclusion
      // and has the special __isTransclusionFragment flag, unwrap its children
      if (expanded.type === NodeType.Element && 
          expanded.isFragment && 
          (expanded as any).__isTransclusionFragment) {
        // Add the fragment's children directly, not the fragment itself
        for (const fragmentChild of expanded.children) {
          fragmentChild.parent = node;
          expandedChildren.push(fragmentChild);
        }
      } else {
        expandedChildren.push(expanded);
      }
    }
    
    return {
      ...node,
      children: expandedChildren
    } as AnyStmlNode;
  }
  
  return node;
}