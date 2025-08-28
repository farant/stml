import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { parseStmlFileSync, S } from '../../src';
import { findStmlFiles } from '../../src/folder-utils';

export function addCombineCommand(program: Command): void {
  program
    .command('combine <input>')
    .description('Combine multiple STML files from a folder into one document')
    .option('-o, --output <file>', 'output file (default: stdout)')
    .option('-r, --recursive', 'recursively process folders', true)
    .option('--root-tag <tag>', 'root element tag name', 'document')
    .option('--wrapper-tag <tag>', 'wrapper tag for each file content', 'file')
    .option('--add-source', 'add source attribute to wrapper elements', true)
    .option('--extensions <exts>', 'file extensions to include (comma-separated)', '.stml,.xml,.html')
    .option('--ignore <dirs>', 'directories to ignore (comma-separated)', 'node_modules,.git,dist,build')
    .option('--max-files <num>', 'maximum number of files to combine', '1000')
    .option('--format', 'format the output', true)
    .option('--sort', 'sort files alphabetically', true)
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
            ignore
          });
          
          if (options.sort) {
            files.sort();
          }
          
          const maxFiles = parseInt(options.maxFiles);
          if (files.length > maxFiles) {
            console.error(`⚠️  Found ${files.length} files, limiting to first ${maxFiles}`);
            files = files.slice(0, maxFiles);
          }
          
          if (files.length === 0) {
            console.error('⚠️  No matching files found in directory');
            process.exit(1);
          }
          
          console.error(`📊 Combining ${files.length} file(s)`);
        } else if (stats.isFile()) {
          // Single file (just wrap it)
          files = [inputPath];
        } else {
          console.error(`Error: ${inputPath} is neither a file nor a directory`);
          process.exit(1);
        }
        
        // Build combined document
        const lines: string[] = [`<${options.rootTag}>`];
        let successCount = 0;
        let errorCount = 0;
        
        for (const file of files) {
          try {
            const relPath = path.relative(inputPath, file);
            process.stderr.write(`\r  Processing: ${relPath}...`);
            
            const content = fs.readFileSync(file, 'utf-8');
            const doc = parseStmlFileSync(file);
            const stml = S(doc);
            
            // Add wrapper with optional source attribute
            const sourceAttr = options.addSource ? ` source="${relPath}"` : '';
            lines.push(`  <${options.wrapperTag}${sourceAttr}>`);
            
            // Add the content (indented)
            const formatted = stml.format({ indent: '  ' });
            const indentedContent = formatted.split('\n')
              .map(line => line ? '    ' + line : '')
              .join('\n');
            lines.push(indentedContent);
            
            lines.push(`  </${options.wrapperTag}>`);
            successCount++;
          } catch (err: any) {
            errorCount++;
            console.error(`\n  ❌ Error processing ${file}: ${err.message}`);
            
            // Add error comment
            const relPath = path.relative(inputPath, file);
            lines.push(`  <!-- Error loading ${relPath}: ${err.message} -->`);
          }
        }
        
        lines.push(`</${options.rootTag}>`);
        
        console.error(`\n✅ Combined ${successCount} file(s) successfully`);
        if (errorCount > 0) {
          console.error(`⚠️  ${errorCount} file(s) had errors`);
        }
        
        // Generate output
        let output = lines.join('\n');
        
        // Format if requested
        if (options.format) {
          try {
            output = S(output).format({ indent: '  ' });
          } catch (err) {
            console.error('⚠️  Could not format output, using raw combined content');
          }
        }
        
        // Write output
        if (options.output) {
          const outputPath = path.resolve(options.output);
          fs.writeFileSync(outputPath, output, 'utf-8');
          console.error(`\n💾 Combined document saved to: ${outputPath}`);
        } else {
          console.log(output);
        }
        
      } catch (error: any) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
      }
    });
}