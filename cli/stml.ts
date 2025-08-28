#!/usr/bin/env bun

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { 
  parseStmlFileSync, 
  S, 
  formatStml, 
  formatXml,
  parseStmlWithContext,
  StmlParser
} from '../src';
import { addTaxonomyCommand } from './commands/taxonomy';
import { addCombineCommand } from './commands/combine';
import { addFolderQueryCommand } from './commands/folder-query';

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

// Query command - query elements using CSS selectors
program
  .command('query <input> <selector>')
  .alias('find')
  .description('Query elements in an STML file using CSS selectors')
  .option('--count', 'show only the count of matching elements', false)
  .option('--text', 'show text content of matching elements', false)
  .option('--attrs', 'show attributes of matching elements', false)
  .option('--format <type>', 'output format: stml, xml, or text', 'stml')
  .action((input: string, selector: string, options: any) => {
    try {
      const inputPath = path.resolve(input);
      
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: File not found: ${inputPath}`);
        process.exit(1);
      }
      
      const doc = parseStmlFileSync(inputPath);
      const stml = S(doc);
      const results = stml.find(selector);
      
      if (options.count) {
        console.log(results.length);
      } else if (results.length === 0) {
        console.log('No matching elements found');
      } else {
        console.log(`Found ${results.length} matching element(s):\n`);
        
        results.each((node, i) => {
          const el = S(node);
          console.log(`[${i + 1}] ${el.tagName()}`);
          
          if (options.attrs) {
            const attrs = el.attributes();
            if (Object.keys(attrs).length > 0) {
              console.log(`    Attributes: ${JSON.stringify(attrs)}`);
            }
          }
          
          if (options.text) {
            const text = el.text().trim();
            if (text) {
              const preview = text.length > 100 ? text.substring(0, 100) + '...' : text;
              console.log(`    Text: ${preview}`);
            }
          }
          
          if (options.format !== 'text') {
            const formatted = options.format === 'xml' 
              ? el.formatXml({ indent: '  ' })
              : el.format({ indent: '  ' });
            console.log('    Content:');
            console.log(formatted.split('\n').map((line: string) => '      ' + line).join('\n'));
          }
          
          console.log();
        });
      }
    } catch (error: any) {
      console.error(`Error querying file: ${error.message}`);
      process.exit(1);
    }
  });

// Test command - test various STML features
program
  .command('test <input>')
  .description('Test and analyze STML file features')
  .option('--features', 'list all STML features used in the file', false)
  .option('--tree', 'show document tree structure', false)
  .option('--capture', 'analyze capture operators', false)
  .action((input: string, options: any) => {
    try {
      const inputPath = path.resolve(input);
      
      if (!fs.existsSync(inputPath)) {
        console.error(`Error: File not found: ${inputPath}`);
        process.exit(1);
      }
      
      const content = fs.readFileSync(inputPath, 'utf-8');
      
      // Parse with preserveCaptureOperators to see capture syntax
      const parser = new StmlParser(content, { preserveCaptureOperators: true });
      const docWithCaptures = parser.parse();
      const docProcessed = parseStmlFileSync(inputPath);
      
      const stmlWithCaptures = S(docWithCaptures);
      const stmlProcessed = S(docProcessed);
      
      if (options.features) {
        console.log('📋 STML Features Used:\n');
        
        // Check for fragments
        const fragments = stmlProcessed.find(':is(fragment)');
        if (fragments.length > 0) {
          console.log(`✓ Fragments: ${fragments.length} found`);
        }
        
        // Check for raw content tags
        const rawTags = stmlProcessed.find('*').filter((el: any) => {
          return el.node && el.node.isRawContent === true;
        });
        if (rawTags.length > 0) {
          console.log(`✓ Raw content tags (!): ${rawTags.length} found`);
        }
        
        // Check for transclusions
        if (stmlProcessed.hasTransclusions()) {
          const count = countTransclusions(docProcessed);
          console.log(`✓ Transclusions: ${count} found`);
        }
        
        // Check for labels with namespaces
        const withNamespaces = stmlProcessed.find('*[labels*="::"]');
        if (withNamespaces.length > 0) {
          console.log(`✓ Namespaced labels: ${withNamespaces.length} elements`);
        }
        
        // Check for UUID/NanoID attributes
        const withUuid = stmlProcessed.find('[uuid]');
        const withNid = stmlProcessed.find('[nid]');
        if (withUuid.length > 0) {
          console.log(`✓ UUID attributes: ${withUuid.length} elements`);
        }
        if (withNid.length > 0) {
          console.log(`✓ NanoID attributes: ${withNid.length} elements`);
        }
        
        // Check for capture operators in source
        if (content.includes('<(') || content.includes('(>') || content.includes('<)') || 
            content.includes(')>') || content.includes('<=') || content.includes('=>')) {
          console.log(`✓ Capture operators: detected in source`);
        }
      }
      
      if (options.tree) {
        console.log('\n🌳 Document Tree Structure:\n');
        printTree(docProcessed.rootElement || docProcessed, 0);
      }
      
      if (options.capture) {
        console.log('\n🎯 Capture Operator Analysis:\n');
        
        // Compare structures
        console.log('Before capture processing (preserveCaptureOperators: true):');
        console.log(stmlWithCaptures.format({ indent: '  ' }));
        
        console.log('\nAfter capture processing:');
        console.log(stmlProcessed.formatXml({ indent: '  ' }));
      }
      
    } catch (error: any) {
      console.error(`Error testing file: ${error.message}`);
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

// Helper function to print tree structure
function printTree(node: any, depth: number = 0) {
  const indent = '  '.repeat(depth);
  const prefix = depth === 0 ? '' : '├─ ';
  
  if (node.type === 'Document') {
    console.log('Document');
    if (node.rootElement) {
      printTree(node.rootElement, depth + 1);
    }
    for (const child of node.children || []) {
      printTree(child, depth + 1);
    }
  } else if (node.type === 'Element') {
    const attrEntries = Array.from(node.attributes.entries()) as [string, string][];
    const attrs = node.attributes.size > 0 
      ? ` [${attrEntries.map(([k, v]) => `${k}="${v}"`).join(' ')}]`
      : '';
    const fragment = node.isFragment ? ` (fragment#${node.fragmentId || ''})` : '';
    const raw = node.isRawContent ? '!' : '';
    console.log(`${indent}${prefix}${node.tagName}${raw}${fragment}${attrs}`);
    for (const child of node.children || []) {
      printTree(child, depth + 1);
    }
  } else if (node.type === 'Text') {
    const text = node.content.trim();
    if (text) {
      const preview = text.length > 60 ? text.substring(0, 60) + '...' : text;
      console.log(`${indent}${prefix}"${preview}"`);
    }
  } else if (node.type === 'Transclusion') {
    console.log(`${indent}${prefix}<<${node.selector}>>`);
  } else if (node.type === 'Comment') {
    const preview = node.content.length > 60 ? node.content.substring(0, 60) + '...' : node.content;
    console.log(`${indent}${prefix}<!-- ${preview} -->`);
  }
}

// Add new commands
addTaxonomyCommand(program);
addCombineCommand(program);
addFolderQueryCommand(program);

// Parse arguments
program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}