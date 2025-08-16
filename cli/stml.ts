#!/usr/bin/env bun

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { 
  parseStmlFileSync, 
  S, 
  formatStml, 
  formatXml,
  parseStmlWithContext
} from '../src';

const program = new Command();

program
  .name('stml')
  .description('STML (Structured Text Markup Language) CLI tool')
  .version('1.0.0');

// Convert command - convert STML to XML
program
  .command('convert <input>')
  .alias('to-xml')
  .description('Convert an STML file to XML format')
  .option('-o, --output <file>', 'output file (default: stdout)')
  .option('-f, --format', 'format/pretty-print the output', false)
  .option('--indent <spaces>', 'indentation spaces (default: 2)', '2')
  .action((input: string, options: any) => {
    try {
      // Read and parse the STML file
      const inputPath = path.resolve(input);
      
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: File not found: ${inputPath}`);
        process.exit(1);
      }
      
      const doc = parseStmlFileSync(inputPath);
      const stml = S(doc);
      
      // Convert to XML
      let output: string;
      if (options.format) {
        output = stml.formatXml({
          indent: ' '.repeat(parseInt(options.indent)),
          sortAttributes: false
        });
      } else {
        output = stml.outerXml();
      }
      
      // Write output
      if (options.output) {
        const outputPath = path.resolve(options.output);
        fs.writeFileSync(outputPath, output, 'utf-8');
        console.log(`✅ Converted to XML: ${outputPath}`);
      } else {
        console.log(output);
      }
    } catch (error: any) {
      console.error(`Error converting file: ${error.message}`);
      process.exit(1);
    }
  });

// Resolve command - expand all transclusions
program
  .command('resolve <input>')
  .alias('expand')
  .description('Resolve all transclusions in an STML file')
  .option('-o, --output <file>', 'output file (default: stdout)')
  .option('-f, --format', 'format/pretty-print the output', false)
  .option('--indent <spaces>', 'indentation spaces (default: 2)', '2')
  .option('--max-depth <depth>', 'maximum transclusion depth (default: 10)', '10')
  .action((input: string, options: any) => {
    try {
      // Read and parse the STML file
      const inputPath = path.resolve(input);
      
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: File not found: ${inputPath}`);
        process.exit(1);
      }
      
      const doc = parseStmlFileSync(inputPath);
      const stml = S(doc);
      
      // Check if there are transclusions
      if (!stml.hasTransclusions()) {
        console.warn('⚠️  No transclusions found in the file');
      }
      
      // Expand transclusions
      const expanded = stml.expandTransclusions({
        maxDepth: parseInt(options.maxDepth)
      });
      
      // Format output
      let output: string;
      if (options.format) {
        output = expanded.format({
          indent: ' '.repeat(parseInt(options.indent)),
          sortAttributes: false
        });
      } else {
        output = expanded.toString();
      }
      
      // Write output
      if (options.output) {
        const outputPath = path.resolve(options.output);
        fs.writeFileSync(outputPath, output, 'utf-8');
        console.log(`✅ Resolved transclusions: ${outputPath}`);
      } else {
        console.log(output);
      }
    } catch (error: any) {
      console.error(`Error resolving file: ${error.message}`);
      process.exit(1);
    }
  });

// Format command - format/pretty-print STML
program
  .command('format <input>')
  .alias('fmt')
  .description('Format/pretty-print an STML file')
  .option('-o, --output <file>', 'output file (default: overwrites input)')
  .option('--indent <spaces>', 'indentation spaces (default: 2)', '2')
  .option('--sort-attrs', 'sort attributes alphabetically', false)
  .option('--xml', 'format as XML instead of STML', false)
  .action((input: string, options: any) => {
    try {
      // Read and parse the STML file
      const inputPath = path.resolve(input);
      
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: File not found: ${inputPath}`);
        process.exit(1);
      }
      
      const doc = parseStmlFileSync(inputPath);
      const stml = S(doc);
      
      // Format the file
      const formatOptions = {
        indent: ' '.repeat(parseInt(options.indent)),
        sortAttributes: options.sortAttrs
      };
      
      const output = options.xml 
        ? stml.formatXml(formatOptions)
        : stml.format(formatOptions);
      
      // Write output
      const outputPath = options.output 
        ? path.resolve(options.output)
        : inputPath;
        
      fs.writeFileSync(outputPath, output, 'utf-8');
      console.log(`✅ Formatted: ${outputPath}`);
    } catch (error: any) {
      console.error(`Error formatting file: ${error.message}`);
      process.exit(1);
    }
  });

// Parse command - parse and show structure
program
  .command('parse <input>')
  .description('Parse an STML file and display its structure')
  .option('--json', 'output as JSON', false)
  .option('--stats', 'show statistics about the document', false)
  .action((input: string, options: any) => {
    try {
      // Read and parse the STML file
      const inputPath = path.resolve(input);
      
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: File not found: ${inputPath}`);
        process.exit(1);
      }
      
      const doc = parseStmlFileSync(inputPath);
      const stml = S(doc);
      
      if (options.json) {
        // Output document structure as JSON
        const structure = {
          rootElement: doc.rootElement ? {
            tagName: doc.rootElement.tagName,
            attributes: Object.fromEntries(doc.rootElement.attributes),
            childrenCount: doc.rootElement.children.length
          } : null,
          hasTransclusions: stml.hasTransclusions(),
          fileContext: (doc as any).__fileContext
        };
        console.log(JSON.stringify(structure, null, 2));
      } else if (options.stats) {
        // Show statistics
        console.log('📊 Document Statistics:');
        console.log('─'.repeat(30));
        
        const allElements = stml.find('*');
        const fragments = stml.find(':is(fragment)');
        const transclusions = countTransclusions(doc);
        
        console.log(`Elements: ${allElements.length}`);
        console.log(`Fragments: ${fragments.length}`);
        console.log(`Transclusions: ${transclusions}`);
        console.log(`Has file context: ${!!(doc as any).__fileContext}`);
        
        if ((doc as any).__fileContext) {
          const context = (doc as any).__fileContext;
          console.log(`Current file: ${path.basename(context.currentFile)}`);
          console.log(`Working dir: ${context.cwd}`);
        }
      } else {
        // Default: show formatted structure
        console.log(stml.format({ indent: '  ' }));
      }
    } catch (error: any) {
      console.error(`Error parsing file: ${error.message}`);
      process.exit(1);
    }
  });

// Validate command - validate STML syntax
program
  .command('validate <input>')
  .description('Validate an STML file for syntax errors')
  .option('--quiet', 'only show errors', false)
  .action((input: string, options: any) => {
    try {
      // Read and parse the STML file
      const inputPath = path.resolve(input);
      
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: File not found: ${inputPath}`);
        process.exit(1);
      }
      
      // Try to parse the file
      const doc = parseStmlFileSync(inputPath);
      
      if (!options.quiet) {
        console.log(`✅ Valid STML file: ${inputPath}`);
      }
      process.exit(0);
    } catch (error: any) {
      console.error(`❌ Invalid STML file: ${input}`);
      console.error(`   ${error.message}`);
      process.exit(1);
    }
  });

// Helper function to count transclusions
function countTransclusions(node: any): number {
  let count = 0;
  
  if (node.type === 'Transclusion') {
    count++;
  }
  
  if (node.children) {
    for (const child of node.children) {
      count += countTransclusions(child);
    }
  }
  
  return count;
}

// Parse arguments
program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}