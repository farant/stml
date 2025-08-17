export { StmlParser } from './parser';
export { Tokenizer, TokenType } from './tokenizer';
export type { Token } from './tokenizer';
export * from './types';
export * from './utils';
export * from './query';
export { Stml, stml, S } from './stml';
export { formatStml, formatXml, prettyPrint, StmlFormatter } from './formatter';
export type { FormatOptions } from './formatter';
export { generateUUID, generateNanoId, formatNanoId } from './uuid';
export { resolveTransclusion, expandTransclusions, hasTransclusions } from './transclusion';
export type { TransclusionOptions } from './transclusion';
export { 
  parseStmlFile, 
  parseStmlFileSync, 
  parseStmlWithContext,
  parseFileTransclusionSelector,
  isFileSelector 
} from './file-parser';
export type { ParseFileOptions, FileContext } from './file-parser';

import { StmlParser } from './parser';

export function parseStml(stml: string, options?: { preserveCaptureOperators?: boolean }) {
  const parser = new StmlParser(stml, options);
  return parser.parse();
}

export function parseStmlSync(stml: string, options?: { preserveCaptureOperators?: boolean }) {
  return parseStml(stml, options);
}