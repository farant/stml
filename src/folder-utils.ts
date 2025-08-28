import * as fs from 'fs';
import * as path from 'path';

export interface FolderOptions {
  recursive?: boolean;
  extensions?: string[];
  ignore?: string[];
  maxDepth?: number;
  followSymlinks?: boolean;
}

/**
 * Find all STML files in a directory
 */
export function findStmlFiles(
  dirPath: string, 
  options: FolderOptions = {}
): string[] {
  const {
    recursive = true,
    extensions = ['.stml', '.xml', '.html'],
    ignore = ['node_modules', '.git', 'dist', 'build'],
    maxDepth = 100,
    followSymlinks = false
  } = options;

  const files: string[] = [];
  
  function walk(dir: string, depth: number = 0): void {
    if (depth > maxDepth) return;
    
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (err) {
      console.error(`Error reading directory ${dir}:`, err);
      return;
    }
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      // Skip ignored directories
      if (ignore.includes(entry.name)) continue;
      
      if (entry.isDirectory()) {
        if (recursive) {
          walk(fullPath, depth + 1);
        }
      } else if (entry.isFile() || (followSymlinks && entry.isSymbolicLink())) {
        // Check extension
        const ext = path.extname(entry.name).toLowerCase();
        if (extensions.includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  }
  
  walk(dirPath);
  return files.sort();
}

/**
 * Process files in batches (useful for large directories)
 */
export async function* processStmlFilesInBatches(
  dirPath: string,
  batchSize: number = 10,
  options: FolderOptions = {}
): AsyncGenerator<string[], void, unknown> {
  const files = findStmlFiles(dirPath, options);
  
  for (let i = 0; i < files.length; i += batchSize) {
    yield files.slice(i, i + batchSize);
  }
}

/**
 * Get file statistics for a directory
 */
export interface DirectoryStats {
  totalFiles: number;
  totalSize: number;
  filesByExtension: Map<string, number>;
  largestFile: { path: string; size: number } | null;
  oldestFile: { path: string; mtime: Date } | null;
  newestFile: { path: string; mtime: Date } | null;
}

export function getDirectoryStats(
  dirPath: string,
  options: FolderOptions = {}
): DirectoryStats {
  const files = findStmlFiles(dirPath, options);
  const stats: DirectoryStats = {
    totalFiles: files.length,
    totalSize: 0,
    filesByExtension: new Map(),
    largestFile: null,
    oldestFile: null,
    newestFile: null
  };
  
  for (const file of files) {
    try {
      const fileStat = fs.statSync(file);
      stats.totalSize += fileStat.size;
      
      // Track by extension
      const ext = path.extname(file).toLowerCase();
      stats.filesByExtension.set(ext, (stats.filesByExtension.get(ext) || 0) + 1);
      
      // Track largest
      if (!stats.largestFile || fileStat.size > stats.largestFile.size) {
        stats.largestFile = { path: file, size: fileStat.size };
      }
      
      // Track oldest
      if (!stats.oldestFile || fileStat.mtime < stats.oldestFile.mtime) {
        stats.oldestFile = { path: file, mtime: fileStat.mtime };
      }
      
      // Track newest
      if (!stats.newestFile || fileStat.mtime > stats.newestFile.mtime) {
        stats.newestFile = { path: file, mtime: fileStat.mtime };
      }
    } catch (err) {
      console.error(`Error getting stats for ${file}:`, err);
    }
  }
  
  return stats;
}

/**
 * Filter files by content (useful for finding files with specific tags/attributes)
 */
export function filterFilesByContent(
  files: string[],
  predicate: (content: string, filePath: string) => boolean
): string[] {
  const filtered: string[] = [];
  
  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      if (predicate(content, file)) {
        filtered.push(file);
      }
    } catch (err) {
      console.error(`Error reading ${file}:`, err);
    }
  }
  
  return filtered;
}

/**
 * Group files by a property extracted from their path or content
 */
export function groupFiles<T>(
  files: string[],
  keyExtractor: (filePath: string) => T
): Map<T, string[]> {
  const groups = new Map<T, string[]>();
  
  for (const file of files) {
    const key = keyExtractor(file);
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(file);
  }
  
  return groups;
}

/**
 * Create a relative path map (useful for generating reports)
 */
export function createRelativePathMap(
  files: string[],
  baseDir?: string
): Map<string, string> {
  const base = baseDir || findCommonBasePath(files);
  const map = new Map<string, string>();
  
  for (const file of files) {
    const relative = path.relative(base, file);
    map.set(file, relative);
  }
  
  return map;
}

/**
 * Find the common base path for a list of files
 */
export function findCommonBasePath(files: string[]): string {
  if (files.length === 0) return '';
  if (files.length === 1) return path.dirname(files[0]);
  
  const parts = files[0].split(path.sep);
  let common = '';
  
  for (let i = 0; i < parts.length; i++) {
    const testPath = parts.slice(0, i + 1).join(path.sep);
    if (files.every(f => f.startsWith(testPath))) {
      common = testPath;
    } else {
      break;
    }
  }
  
  return common;
}