export enum NodeType {
  Document = 'Document',
  Element = 'Element',
  Text = 'Text',
  Comment = 'Comment',
  ProcessingInstruction = 'ProcessingInstruction',
  DocType = 'DocType',
  Transclusion = 'Transclusion'
}

export interface PositionRange {
  start: number;     // absolute position in original string
  end: number;       // absolute position in original string  
  startLine?: number;
  startColumn?: number;
  endLine?: number;
  endColumn?: number;
}

export interface StmlNode {
  type: NodeType;
  parent?: AnyStmlNode;
  position?: PositionRange;  // position in original source
}

export interface DocumentNode extends StmlNode {
  type: NodeType.Document;
  children: AnyStmlNode[];
  docType?: DocTypeNode;
  rootElement?: ElementNode;
}

export type CaptureDirection = 'forward' | 'backward' | 'sandwich' | 'none';

export interface ElementNode extends StmlNode {
  type: NodeType.Element;
  tagName: string;
  attributes: Map<string, string>;
  children: AnyStmlNode[];
  namespace?: string;
  namespacePrefix?: string;
  isRawContent?: boolean;
  isFragment?: boolean;
  fragmentId?: string;
  captureDirection?: CaptureDirection;
  captureCount?: number; // Number of capture operators (e.g., ((( = 3)
}

export interface TextNode extends StmlNode {
  type: NodeType.Text;
  content: string;
}

export interface CommentNode extends StmlNode {
  type: NodeType.Comment;
  content: string;
}

export interface ProcessingInstructionNode extends StmlNode {
  type: NodeType.ProcessingInstruction;
  target: string;
  data: string;
}

export interface DocTypeNode extends StmlNode {
  type: NodeType.DocType;
  declaration: string;
}

export interface TransclusionNode extends StmlNode {
  type: NodeType.Transclusion;
  selector: string;
}

export type AnyStmlNode = 
  | DocumentNode
  | ElementNode
  | TextNode
  | CommentNode
  | ProcessingInstructionNode
  | DocTypeNode
  | TransclusionNode;