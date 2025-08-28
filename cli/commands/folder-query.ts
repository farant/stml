import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { parseStmlFileSync, S } from '../../src';
import { findStmlFiles } from '../../src/folder-utils';

interface QueryResult {
  file: string;
  matches: any[];
  count: number;
}

export function addFolderQueryCommand(program: Command): void {
  program
    .command('folder-query <folder> <selector>')
    .alias('fq')
    .description('Query all STML files in a folder using a CSS selector')
    .option('-r, --recursive', 'recursively process folders', true)
    .option('--extensions <exts>', 'file extensions to include (comma-separated)', '.stml,.xml,.html')
    .option('--ignore <dirs>', 'directories to ignore (comma-separated)', 'node_modules,.git,dist,build')
    .option('--count-only', 'only show count of matches per file', false)
    .option('--files-only', 'only list files with matches', false)
    .option('--first <n>', 'only show first N matches per file', '0')
    .option('--total', 'show total count across all files', false)
    .option('--format <type>', 'output format: text, json, csv', 'text')
    .option('--no-empty', 'skip files with no matches', false)
    .action(async (folder: string, selector: string, options: any) => {
      try {
        const folderPath = path.resolve(folder);
        
        if (!fs.existsSync(folderPath)) {
          console.error(`Error: Folder not found: ${folderPath}`);
          process.exit(1);
        }
        
        const stats = fs.statSync(folderPath);
        if (!stats.isDirectory()) {
          console.error(`Error: ${folderPath} is not a directory`);
          process.exit(1);
        }
        
        // Find files
        const extensions = options.extensions.split(',').map((e: string) => e.trim());
        const ignore = options.ignore.split(',').map((d: string) => d.trim());
        
        const files = findStmlFiles(folderPath, {
          recursive: options.recursive,
          extensions,
          ignore
        });
        
        if (files.length === 0) {
          console.error('⚠️  No matching files found in directory');
          process.exit(1);
        }
        
        console.error(`🔍 Searching ${files.length} file(s) for selector: ${selector}\n`);
        
        const results: QueryResult[] = [];
        let totalMatches = 0;
        let filesWithMatches = 0;
        let errorCount = 0;
        
        // Process each file
        for (const file of files) {
          try {
            const relPath = path.relative(process.cwd(), file);
            process.stderr.write(`\r  Searching: ${relPath}...`);
            
            const doc = parseStmlFileSync(file);
            const stml = S(doc);
            const matches = stml.find(selector);
            
            if (matches.length > 0 || !options.noEmpty) {
              const result: QueryResult = {
                file: relPath,
                matches: [],
                count: matches.length
              };
              
              if (!options.countOnly && !options.filesOnly) {
                const limit = options.first > 0 ? parseInt(options.first) : matches.length;
                matches.each((node, i) => {
                  if (i < limit) {
                    const el = S(node);
                    result.matches.push({
                      tagName: el.tagName(),
                      text: el.text().substring(0, 100),
                      html: el.outerStml().substring(0, 200)
                    });
                  }
                });
              }
              
              results.push(result);
              totalMatches += matches.length;
              if (matches.length > 0) filesWithMatches++;
            }
          } catch (err: any) {
            errorCount++;
            console.error(`\n  ❌ Error processing ${file}: ${err.message}`);
          }
        }
        
        console.error('\r' + ' '.repeat(80) + '\r'); // Clear progress line
        
        // Output results based on format
        if (options.format === 'json') {
          const jsonOutput = {
            query: selector,
            folder: folderPath,
            totalFiles: files.length,
            filesWithMatches,
            totalMatches,
            results: results
          };
          console.log(JSON.stringify(jsonOutput, null, 2));
          
        } else if (options.format === 'csv') {
          // CSV header
          console.log('File,Count,Sample');
          for (const result of results) {
            const sample = result.matches[0]?.text || '';
            console.log(`"${result.file}",${result.count},"${sample.replace(/"/g, '""')}"`);
          }
          
        } else {
          // Text format
          for (const result of results) {
            if (result.count > 0 || !options.noEmpty) {
              if (options.filesOnly) {
                if (result.count > 0) {
                  console.log(result.file);
                }
              } else if (options.countOnly) {
                console.log(`${result.file}: ${result.count} matches`);
              } else {
                console.log(`\n📄 ${result.file} (${result.count} matches)`);
                console.log('─'.repeat(50));
                
                for (const match of result.matches) {
                  console.log(`  <${match.tagName}>`);
                  if (match.text.trim()) {
                    console.log(`    Text: ${match.text.trim()}`);
                  }
                  console.log('');
                }
              }
            }
          }
          
          if (options.total) {
            console.log('\n' + '═'.repeat(50));
            console.log(`📊 Summary:`);
            console.log(`  Total files searched: ${files.length}`);
            console.log(`  Files with matches: ${filesWithMatches}`);
            console.log(`  Total matches: ${totalMatches}`);
            if (errorCount > 0) {
              console.log(`  Errors: ${errorCount}`);
            }
          }
        }
        
      } catch (error: any) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
      }
    });
}