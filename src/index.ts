export { StmlParser } from './parser';
export { Tokenizer, TokenType } from './tokenizer';
export type { Token } from './tokenizer';
export * from './types';
export * from './utils';
export * from './query';
export { Stml, stml, S } from './stml';

import { StmlParser } from './parser';

export function parseStml(stml: string) {
  const parser = new StmlParser(stml);
  return parser.parse();
}

export function parseStmlSync(stml: string) {
  return parseStml(stml);
}