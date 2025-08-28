import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { parseStmlFileSync, S } from '../../src';
import { TaxonomyBuilder } from '../../src/taxonomy';
import { findStmlFiles, getDirectoryStats } from '../../src/folder-utils';
import type { DocumentNode } from '../../src/types';

export function addTaxonomyCommand(program: Command): void {
  program
    .command('taxonomy <input>')
    .description('Generate a taxonomy from STML file(s) or folder')
    .option('-o, --output <file>', 'output file (default: stdout)')
    .option('-r, --recursive', 'recursively process folders', true)
    .option('--extensions <exts>', 'file extensions to include (comma-separated)', '.stml,.xml,.html')
    .option('--ignore <dirs>', 'directories to ignore (comma-separated)', 'node_modules,.git,dist,build')
    .option('--max-depth <depth>', 'maximum folder depth', '10')
    .option('--stats', 'show statistics about processed files', false)
    .option('--format', 'format the output', true)
    .action(async (input: string, options: any) => {
      try {
        const inputPath = path.resolve(input);
        const stats = fs.statSync(inputPath);
        
        let files: string[] = [];
        
        if (stats.isDirectory()) {
          // Process directory
          console.error(`📁 Processing directory: ${inputPath}`);
          
          const extensions = options.extensions.split(',').map((e: string) => e.trim());
          const ignore = options.ignore.split(',').map((d: string) => d.trim());
          
          files = findStmlFiles(inputPath, {
            recursive: options.recursive,
            extensions,
            ignore,
            maxDepth: parseInt(options.maxDepth)
          });
          
          if (files.length === 0) {
            console.error('⚠️  No matching files found in directory');
            process.exit(1);
          }
          
          console.error(`📊 Found ${files.length} file(s) to process`);
          
          if (options.stats) {
            const dirStats = getDirectoryStats(inputPath, { extensions, ignore });
            console.error('\n📈 Directory Statistics:');
            console.error(`  Total files: ${dirStats.totalFiles}`);
            console.error(`  Total size: ${(dirStats.totalSize / 1024 / 1024).toFixed(2)} MB`);
            console.error(`  File types:`);
            for (const [ext, count] of dirStats.filesByExtension) {
              console.error(`    ${ext}: ${count} files`);
            }
            if (dirStats.largestFile) {
              console.error(`  Largest: ${path.basename(dirStats.largestFile.path)} (${(dirStats.largestFile.size / 1024).toFixed(2)} KB)`);
            }
            console.error('');
          }
        } else if (stats.isFile()) {
          // Single file
          files = [inputPath];
        } else {
          console.error(`Error: ${inputPath} is neither a file nor a directory`);
          process.exit(1);
        }
        
        // Build taxonomy
        const builder = new TaxonomyBuilder();
        let successCount = 0;
        let errorCount = 0;
        
        for (const file of files) {
          try {
            const relPath = path.relative(process.cwd(), file);
            process.stderr.write(`\r  Processing: ${relPath}...`);
            
            const doc = parseStmlFileSync(file);
            builder.addDocument(doc);
            successCount++;
          } catch (err: any) {
            errorCount++;
            console.error(`\n  ❌ Error processing ${file}: ${err.message}`);
          }
        }
        
        console.error(`\n✅ Processed ${successCount} file(s) successfully`);
        if (errorCount > 0) {
          console.error(`⚠️  ${errorCount} file(s) had errors`);
        }
        
        // Generate output
        const output = builder.toStml();
        
        // Format if requested
        let finalOutput = output;
        if (options.format) {
          const formatted = S(output).format({ 
            indent: '  ',
            autoForwardCapture: true  // Enable capture operators for single-child elements
          });
          finalOutput = formatted;
        }
        
        // Write output
        if (options.output) {
          const outputPath = path.resolve(options.output);
          fs.writeFileSync(outputPath, finalOutput, 'utf-8');
          console.error(`\n💾 Taxonomy saved to: ${outputPath}`);
        } else {
          console.log(finalOutput);
        }
        
      } catch (error: any) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
      }
    });
}