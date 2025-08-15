export { XmlParser } from './parser';
export { Tokenizer, TokenType } from './tokenizer';
export type { Token } from './tokenizer';
export * from './types';
export * from './utils';
export * from './query';

import { XmlParser } from './parser';

export function parseXml(xml: string) {
  const parser = new XmlParser(xml);
  return parser.parse();
}

export function parseXmlSync(xml: string) {
  return parseXml(xml);
}