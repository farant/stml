export enum NodeType {
  Document = 'Document',
  Element = 'Element',
  Text = 'Text',
  Comment = 'Comment',
  CData = 'CData',
  ProcessingInstruction = 'ProcessingInstruction',
  DocType = 'DocType'
}

export interface StmlNode {
  type: NodeType;
  parent?: AnyStmlNode;
}

export interface DocumentNode extends StmlNode {
  type: NodeType.Document;
  children: AnyStmlNode[];
  docType?: DocTypeNode;
  rootElement?: ElementNode;
}

export interface ElementNode extends StmlNode {
  type: NodeType.Element;
  tagName: string;
  attributes: Map<string, string>;
  children: AnyStmlNode[];
  namespace?: string;
  namespacePrefix?: string;
  isRawContent?: boolean;
}

export interface TextNode extends StmlNode {
  type: NodeType.Text;
  content: string;
}

export interface CommentNode extends StmlNode {
  type: NodeType.Comment;
  content: string;
}

export interface CDataNode extends StmlNode {
  type: NodeType.CData;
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

export type AnyStmlNode = 
  | DocumentNode
  | ElementNode
  | TextNode
  | CommentNode
  | CDataNode
  | ProcessingInstructionNode
  | DocTypeNode;