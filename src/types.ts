export enum NodeType {
  Document = 'Document',
  Element = 'Element',
  Text = 'Text',
  Comment = 'Comment',
  CData = 'CData',
  ProcessingInstruction = 'ProcessingInstruction',
  DocType = 'DocType'
}

export interface XmlNode {
  type: NodeType;
  parent?: AnyXmlNode;
}

export interface DocumentNode extends XmlNode {
  type: NodeType.Document;
  children: AnyXmlNode[];
  docType?: DocTypeNode;
  rootElement?: ElementNode;
}

export interface ElementNode extends XmlNode {
  type: NodeType.Element;
  tagName: string;
  attributes: Map<string, string>;
  children: AnyXmlNode[];
  namespace?: string;
  namespacePrefix?: string;
}

export interface TextNode extends XmlNode {
  type: NodeType.Text;
  content: string;
}

export interface CommentNode extends XmlNode {
  type: NodeType.Comment;
  content: string;
}

export interface CDataNode extends XmlNode {
  type: NodeType.CData;
  content: string;
}

export interface ProcessingInstructionNode extends XmlNode {
  type: NodeType.ProcessingInstruction;
  target: string;
  data: string;
}

export interface DocTypeNode extends XmlNode {
  type: NodeType.DocType;
  declaration: string;
}

export type AnyXmlNode = 
  | DocumentNode
  | ElementNode
  | TextNode
  | CommentNode
  | CDataNode
  | ProcessingInstructionNode
  | DocTypeNode;