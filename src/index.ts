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
export { TaxonomyBuilder } from './taxonomy';
export type { Taxonomy, TagInfo, LabelNode, AttributeInfo } from './taxonomy';
export { 
  findStmlFiles, 
  processStmlFilesInBatches,
  getDirectoryStats,
  filterFilesByContent,
  groupFiles,
  createRelativePathMap,
  findCommonBasePath
} from './folder-utils';
export type { FolderOptions, DirectoryStats } from './folder-utils';

import { StmlParser } from './parser';

export function parseStml(stml: string, options?: {}) {
  const parser = new StmlParser(stml, options);
  return parser.parse();
}

export function parseStmlSync(stml: string, options?: {}) {
  return parseStml(stml, options);
}