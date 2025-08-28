import { StmlParser } from './parser';
import type { DocumentNode } from './types';
import * as path from 'path';
import * as fs from 'fs';

export interface ParseFileOptions {
  currentFile?: string;
  cwd?: string;
}

export interface FileContext {
  currentFile: string;
  cwd: string;
}

/**
 * Parse an STML file with file context for transclusion resolution
 */
export async function parseStmlFile(
  filePath: string,
  options: ParseFileOptions = {}
): Promise<DocumentNode> {
  const absolutePath = path.isAbsolute(filePath) 
    ? filePath 
    : path.join(options.cwd || process.cwd(), filePath);
  
  const content = await fs.promises.readFile(absolutePath, 'utf-8');
  
  const parser = new StmlParser(content);
  const doc = parser.parse();
  
  // Attach file context to the document
  (doc as any).__fileContext = {
    currentFile: absolutePath,
    cwd: path.dirname(absolutePath)
  } as FileContext;
  
  return doc;
}

/**
 * Parse an STML file synchronously with file context
 */
export function parseStmlFileSync(
  filePath: string,
  options: ParseFileOptions = {}
): DocumentNode {
  const absolutePath = path.isAbsolute(filePath) 
    ? filePath 
    : path.join(options.cwd || process.cwd(), filePath);
  
  const content = fs.readFileSync(absolutePath, 'utf-8');
  
  const parser = new StmlParser(content as string);
  const doc = parser.parse();
  
  // Attach file context to the document
  (doc as any).__fileContext = {
    currentFile: absolutePath,
    cwd: path.dirname(absolutePath)
  } as FileContext;
  
  return doc;
}

/**
 * Get file context from a document
 */
export function getFileContext(doc: DocumentNode): FileContext | undefined {
  return (doc as any).__fileContext;
}

/**
 * Parse an STML string with explicit file context
 */
export function parseStmlWithContext(
  content: string,
  context: FileContext
): DocumentNode {
  const parser = new StmlParser(content);
  const doc = parser.parse();
  
  // Attach file context to the document
  (doc as any).__fileContext = context;
  
  return doc;
}

/**
 * Check if a selector component is a file selector
 * A selector is identified as a file if it has a slash and no spaces
 */
export function isFileSelector(selector: string): boolean {
  return selector.includes('/') && !selector.includes(' ');
}

/**
 * Parse a transclusion selector to extract file path and inner selector
 * Example: "./example.stml #header" -> { filePath: "./example.stml", selector: "#header" }
 * 
 * Per requirements: "the way a selector component is identified as a file is that 
 * it has a slash in it and no spaces"
 * 
 * So we need to check: does the selector start with something that has a slash
 * but stops at the first space?
 */
export function parseFileTransclusionSelector(selector: string): {
  filePath?: string;
  innerSelector?: string;
} {
  const trimmed = selector.trim();
  
  // Find the first space
  const firstSpaceIndex = trimmed.indexOf(' ');
  
  if (firstSpaceIndex === -1) {
    // No space in the entire selector
    if (isFileSelector(trimmed)) {
      // The entire selector is a file path (has slash, no spaces)
      return { filePath: trimmed };
    }
    // Otherwise it's just a regular selector
    return { innerSelector: trimmed };
  }
  
  // There's a space, so check the part before the space
  const beforeSpace = trimmed.substring(0, firstSpaceIndex);
  const afterSpace = trimmed.substring(firstSpaceIndex + 1).trim();
  
  // Check if the part before the space contains a slash
  if (beforeSpace.includes('/')) {
    // This is a file selector followed by an inner selector
    return {
      filePath: beforeSpace,
      innerSelector: afterSpace || undefined
    };
  }
  
  // The part before space doesn't have a slash, so entire thing is a regular selector
  return { innerSelector: trimmed };
}

/**
 * Resolve a file path relative to the current file context
 * Security: Only allows ./ relative paths, no .. or absolute paths
 */
export function resolveFilePath(
  filePath: string,
  context: FileContext
): string {
  // Security check: disallow absolute paths
  if (path.isAbsolute(filePath)) {
    throw new Error(`Security: Absolute paths not allowed in file transclusion: ${filePath}`);
  }
  
  // Security check: disallow parent directory traversal
  if (filePath.includes('..')) {
    throw new Error(`Security: Parent directory traversal not allowed in file transclusion: ${filePath}`);
  }
  
  // Security check: must start with ./
  if (!filePath.startsWith('./')) {
    throw new Error(`Security: File paths must start with './': ${filePath}`);
  }
  
  // Resolve relative to the directory of the current file
  return path.join(context.cwd, filePath);
}

/**
 * Load and parse a file for transclusion
 */
export async function loadTransclusionFile(
  filePath: string,
  context: FileContext
): Promise<DocumentNode | null> {
  try {
    const absolutePath = resolveFilePath(filePath, context);
    return await parseStmlFile(absolutePath);
  } catch (error) {
    console.error(`Failed to load transclusion file: ${filePath}`, error);
    return null;
  }
}

/**
 * Load and parse a file for transclusion (synchronous)
 */
export function loadTransclusionFileSync(
  filePath: string,
  context: FileContext
): DocumentNode | null {
  try {
    const absolutePath = resolveFilePath(filePath, context);
    return parseStmlFileSync(absolutePath);
  } catch (error) {
    console.error(`Failed to load transclusion file: ${filePath}`, error);
    return null;
  }
}