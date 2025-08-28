import { NodeType } from './types';
import type { DocumentNode, ElementNode, AnyStmlNode } from './types';
import { S } from './stml';

export interface AttributeInfo {
  name: string;
  values: Set<string>;
  occurrences: number;
  required: boolean;
}

export interface TagInfo {
  name: string;
  occurrences: number;
  attributes: Map<string, AttributeInfo>;
  children: Map<string, { occurrences: number; required: boolean }>;
  parents: Set<string>;
  isFragment?: boolean;
  namespacePrefix?: string;
}

export interface LabelNode {
  name: string;
  fullPath: string;
  children: Map<string, LabelNode>;
  occurrences: number;
}

export interface Taxonomy {
  tags: Map<string, TagInfo>;
  labels: LabelNode;
  fragments: Map<string, TagInfo>;
  totalDocuments: number;
  totalElements: number;
}

export class TaxonomyBuilder {
  private taxonomy: Taxonomy;
  private currentDocument: number = 0;
  private tagOccurrencesPerDoc: Map<string, Set<number>> = new Map();
  private childOccurrencesPerDoc: Map<string, Map<string, Set<number>>> = new Map();
  private attrOccurrencesPerDoc: Map<string, Map<string, Set<number>>> = new Map();

  constructor() {
    this.taxonomy = {
      tags: new Map(),
      labels: {
        name: 'root',
        fullPath: '',
        children: new Map(),
        occurrences: 0
      },
      fragments: new Map(),
      totalDocuments: 0,
      totalElements: 0
    };
  }

  /**
   * Add a document to the taxonomy
   */
  addDocument(doc: DocumentNode | string): void {
    const document = typeof doc === 'string' ? S(doc).get(0) as DocumentNode : doc;
    if (document.type !== NodeType.Document) return;

    this.currentDocument = this.taxonomy.totalDocuments++;
    this.processNode(document, null);
    
    // After processing, update required flags
    this.updateRequiredFlags();
  }

  /**
   * Add multiple documents
   */
  addDocuments(docs: (DocumentNode | string)[]): void {
    for (const doc of docs) {
      this.addDocument(doc);
    }
  }

  private processNode(node: AnyStmlNode, parentTag: string | null): void {
    if (node.type === NodeType.Element) {
      this.taxonomy.totalElements++;
      
      const tagName = this.getTagIdentifier(node);
      
      // Track tag info
      let tagInfo = node.isFragment 
        ? this.taxonomy.fragments.get(tagName)
        : this.taxonomy.tags.get(tagName);
      
      if (!tagInfo) {
        tagInfo = {
          name: node.tagName,
          occurrences: 0,
          attributes: new Map(),
          children: new Map(),
          parents: new Set(),
          isFragment: node.isFragment,
          namespacePrefix: node.namespacePrefix
        };
        
        if (node.isFragment) {
          this.taxonomy.fragments.set(tagName, tagInfo);
        } else {
          this.taxonomy.tags.set(tagName, tagInfo);
        }
      }
      
      tagInfo.occurrences++;
      
      // Track document occurrence
      if (!this.tagOccurrencesPerDoc.has(tagName)) {
        this.tagOccurrencesPerDoc.set(tagName, new Set());
      }
      this.tagOccurrencesPerDoc.get(tagName)!.add(this.currentDocument);
      
      // Track parent
      if (parentTag) {
        tagInfo.parents.add(parentTag);
      }
      
      // Process attributes
      for (const [attrName, attrValue] of node.attributes) {
        let attrInfo = tagInfo.attributes.get(attrName);
        if (!attrInfo) {
          attrInfo = {
            name: attrName,
            values: new Set(),
            occurrences: 0,
            required: false
          };
          tagInfo.attributes.set(attrName, attrInfo);
        }
        
        attrInfo.occurrences++;
        attrInfo.values.add(attrValue);
        
        // Track attribute occurrence per document
        const attrKey = `${tagName}::${attrName}`;
        if (!this.attrOccurrencesPerDoc.has(attrKey)) {
          this.attrOccurrencesPerDoc.set(attrKey, new Map());
        }
        if (!this.attrOccurrencesPerDoc.get(attrKey)!.has(tagName)) {
          this.attrOccurrencesPerDoc.get(attrKey)!.set(tagName, new Set());
        }
        this.attrOccurrencesPerDoc.get(attrKey)!.get(tagName)!.add(this.currentDocument);
      }
      
      // Process labels
      const labels = node.attributes.get('labels');
      if (labels) {
        this.processLabels(labels);
      }
      
      // Process children
      const childTags = new Set<string>();
      for (const child of node.children) {
        if (child.type === NodeType.Element) {
          const childTagName = this.getTagIdentifier(child);
          childTags.add(childTagName);
          
          // Track child occurrence
          const childKey = `${tagName}::${childTagName}`;
          if (!this.childOccurrencesPerDoc.has(childKey)) {
            this.childOccurrencesPerDoc.set(childKey, new Set());
          }
          this.childOccurrencesPerDoc.get(childKey)!.add(this.currentDocument);
        }
      }
      
      // Update child info
      for (const childTag of childTags) {
        let childInfo = tagInfo.children.get(childTag);
        if (!childInfo) {
          childInfo = { occurrences: 0, required: false };
          tagInfo.children.set(childTag, childInfo);
        }
        childInfo.occurrences++;
      }
      
      // Recursively process children
      for (const child of node.children) {
        this.processNode(child, tagName);
      }
    } else if (node.type === NodeType.Document && 'children' in node) {
      // Process document children
      for (const child of node.children) {
        this.processNode(child, null);
      }
    }
  }

  private getTagIdentifier(node: ElementNode): string {
    if (node.isFragment) {
      return `#${node.fragmentId || node.tagName}`;
    }
    if (node.namespacePrefix) {
      return `${node.namespacePrefix}:${node.tagName}`;
    }
    return node.tagName;
  }

  private processLabels(labelsStr: string): void {
    const labels = labelsStr.split(/\s+/).filter(l => l);
    
    for (const label of labels) {
      // Handle namespace labels (e.g., ui::button::primary)
      const parts = label.split('::');
      let currentNode = this.taxonomy.labels;
      let fullPath = '';
      
      for (const part of parts) {
        if (fullPath) fullPath += '::';
        fullPath += part;
        
        if (!currentNode.children.has(part)) {
          currentNode.children.set(part, {
            name: part,
            fullPath,
            children: new Map(),
            occurrences: 0
          });
        }
        
        currentNode = currentNode.children.get(part)!;
        currentNode.occurrences++;
      }
    }
  }

  private updateRequiredFlags(): void {
    // Update required flags for attributes
    for (const [tagName, tagInfo] of [...this.taxonomy.tags, ...this.taxonomy.fragments]) {
      const tagDocs = this.tagOccurrencesPerDoc.get(tagName);
      if (!tagDocs) continue;
      
      // Check attributes
      for (const [attrName, attrInfo] of tagInfo.attributes) {
        const attrKey = `${tagName}::${attrName}`;
        const attrTagDocs = this.attrOccurrencesPerDoc.get(attrKey)?.get(tagName);
        
        // Attribute is required if it appears in every document that has this tag
        attrInfo.required = attrTagDocs ? 
          tagDocs.size === attrTagDocs.size && 
          attrInfo.occurrences === tagInfo.occurrences : false;
      }
      
      // Check children
      for (const [childTag, childInfo] of tagInfo.children) {
        const childKey = `${tagName}::${childTag}`;
        const childDocs = this.childOccurrencesPerDoc.get(childKey);
        
        // Child is required if it appears in every document that has this tag
        childInfo.required = childDocs ? 
          tagDocs.size === childDocs.size &&
          childInfo.occurrences === tagInfo.occurrences : false;
      }
    }
  }

  /**
   * Generate STML taxonomy document
   */
  toStml(): string {
    const lines: string[] = ['<taxonomy>'];
    
    // Document summary
    lines.push(`  <summary documents="${this.taxonomy.totalDocuments}" elements="${this.taxonomy.totalElements}"/>`);
    
    // Tags section
    if (this.taxonomy.tags.size > 0) {
      lines.push('  <tags>');
      for (const [tagName, tagInfo] of Array.from(this.taxonomy.tags).sort((a, b) => a[0].localeCompare(b[0]))) {
        this.formatTagInfo(lines, tagInfo, '    ');
      }
      lines.push('  </tags>');
    }
    
    // Fragments section
    if (this.taxonomy.fragments.size > 0) {
      lines.push('  <fragments>');
      for (const [fragName, fragInfo] of Array.from(this.taxonomy.fragments).sort((a, b) => a[0].localeCompare(b[0]))) {
        this.formatTagInfo(lines, fragInfo, '    ');
      }
      lines.push('  </fragments>');
    }
    
    // Labels section
    if (this.taxonomy.labels.children.size > 0) {
      lines.push('  <labels>');
      this.formatLabelTree(lines, this.taxonomy.labels, '    ');
      lines.push('  </labels>');
    }
    
    lines.push('</taxonomy>');
    return lines.join('\n');
  }

  private formatTagInfo(lines: string[], tagInfo: TagInfo, indent: string): void {
    const tagName = tagInfo.isFragment ? `fragment` : 'tag';
    const nameAttr = tagInfo.isFragment ? tagInfo.name.replace('#', '') : tagInfo.name;
    
    lines.push(`${indent}<${tagName} name="${nameAttr}" count="${tagInfo.occurrences}"${tagInfo.namespacePrefix ? ` namespace="${tagInfo.namespacePrefix}"` : ''}>`);
    
    // Attributes
    if (tagInfo.attributes.size > 0) {
      lines.push(`${indent}  <attributes>`);
      for (const [attrName, attrInfo] of Array.from(tagInfo.attributes).sort((a, b) => a[0].localeCompare(b[0]))) {
        const valuesSample = Array.from(attrInfo.values).slice(0, 3).join(', ');
        const moreValues = attrInfo.values.size > 3 ? ` more="${attrInfo.values.size - 3}"` : '';
        lines.push(`${indent}    <attr name="${attrName}" required="${attrInfo.required}" count="${attrInfo.occurrences}" values="${valuesSample}"${moreValues}/>`);
      }
      lines.push(`${indent}  </attributes>`);
    }
    
    // Children
    if (tagInfo.children.size > 0) {
      lines.push(`${indent}  <children>`);
      for (const [childTag, childInfo] of Array.from(tagInfo.children).sort((a, b) => a[0].localeCompare(b[0]))) {
        lines.push(`${indent}    <child name="${childTag}" required="${childInfo.required}" count="${childInfo.occurrences}"/>`);
      }
      lines.push(`${indent}  </children>`);
    }
    
    // Parents
    if (tagInfo.parents.size > 0) {
      lines.push(`${indent}  <parents>`);
      for (const parent of Array.from(tagInfo.parents).sort()) {
        lines.push(`${indent}    <parent name="${parent}"/>`);
      }
      lines.push(`${indent}  </parents>`);
    }
    
    lines.push(`${indent}</${tagName}>`);
  }

  private formatLabelTree(lines: string[], node: LabelNode, indent: string): void {
    for (const [name, child] of Array.from(node.children).sort((a, b) => a[0].localeCompare(b[0]))) {
      if (child.children.size > 0) {
        lines.push(`${indent}<label name="${child.name}" path="${child.fullPath}" count="${child.occurrences}">`);
        this.formatLabelTree(lines, child, indent + '  ');
        lines.push(`${indent}</label>`);
      } else {
        lines.push(`${indent}<label name="${child.name}" path="${child.fullPath}" count="${child.occurrences}"/>`);
      }
    }
  }

  /**
   * Get taxonomy data
   */
  getTaxonomy(): Taxonomy {
    return this.taxonomy;
  }

  /**
   * Reset the builder
   */
  reset(): void {
    this.taxonomy = {
      tags: new Map(),
      labels: {
        name: 'root',
        fullPath: '',
        children: new Map(),
        occurrences: 0
      },
      fragments: new Map(),
      totalDocuments: 0,
      totalElements: 0
    };
    this.currentDocument = 0;
    this.tagOccurrencesPerDoc.clear();
    this.childOccurrencesPerDoc.clear();
    this.attrOccurrencesPerDoc.clear();
  }
}