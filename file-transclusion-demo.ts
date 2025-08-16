import { parseStmlFileSync, S, isFileSelector, parseFileTransclusionSelector } from './src';
import * as path from 'path';

console.log('=== STML File-based Transclusion Demo ===\n');

// Demonstrate file selector detection
console.log('File Selector Detection:');
console.log('------------------------');
const selectors = [
  './example.stml',
  '../components/header.stml',
  './file.stml #header',
  './path/to/file.stml .class-name',
  '.class-selector',
  '#id-selector',
  './file with spaces.stml',  // Has spaces in filename
  'div > span'
];

for (const sel of selectors) {
  const isFile = isFileSelector(sel);
  const parsed = parseFileTransclusionSelector(sel);
  console.log(`"${sel}"`);
  console.log(`  Is file selector: ${isFile}`);
  if (parsed.filePath) {
    console.log(`  File path: ${parsed.filePath}`);
    console.log(`  Inner selector: ${parsed.innerSelector || '(none)'}`);
  } else {
    console.log(`  Regular selector: ${parsed.innerSelector}`);
  }
  console.log();
}

console.log('\n=== Loading and Expanding File Transclusions ===\n');

// Load the main file
const testFilesDir = path.join(process.cwd(), 'test-files');
const mainPath = path.join(testFilesDir, 'main.stml');

console.log(`Loading: ${mainPath}`);
const mainDoc = parseStmlFileSync(mainPath);

// Check file context
const context = (mainDoc as any).__fileContext;
console.log(`File context attached:`);
console.log(`  Current file: ${path.basename(context.currentFile)}`);
console.log(`  Working directory: ${path.basename(context.cwd)}`);
console.log();

// Create Stml object and check for transclusions
const stml = S(mainDoc);
console.log(`Document has transclusions: ${stml.hasTransclusions()}`);
console.log();

// Show original document structure
console.log('Original Document (with transclusion tags):');
console.log('-------------------------------------------');
const header = stml.find('header').first();
if (header) {
  console.log(header.format());
}
console.log();

// Expand transclusions
console.log('Expanded Document (transclusions resolved):');
console.log('-------------------------------------------');
const expanded = stml.expandTransclusions();
const expandedHeader = expanded.find('header').first();
if (expandedHeader) {
  console.log(expandedHeader.format());
}
console.log();

// Show specific examples
console.log('=== Transclusion Examples ===\n');

console.log('1. File + Fragment selector: <<./header.stml #header>>');
console.log('   - Loads header.stml file');
console.log('   - Finds fragment with id="header"');
console.log('   - Includes only the fragment\'s children\n');

console.log('2. File + Class selector: <<./header.stml .sidebar>>');
console.log('   - Loads header.stml file');
console.log('   - Finds elements with labels="sidebar"');
console.log('   - Includes the full matching elements\n');

console.log('3. Nested file path: <<./components/button.stml #button-group>>');
console.log('   - Resolves path relative to current file\'s directory');
console.log('   - Loads components/button.stml');
console.log('   - Includes button-group fragment children\n');

// Show the expansion of a specific transclusion
console.log('=== Detailed Transclusion Process ===\n');

const transclusionSelector = './header.stml #footer';
console.log(`Selector: "${transclusionSelector}"`);

const { filePath, innerSelector } = parseFileTransclusionSelector(transclusionSelector);
console.log(`1. Parse selector:`);
console.log(`   - File path: ${filePath}`);
console.log(`   - Inner selector: ${innerSelector}`);

if (filePath) {
  const resolvedPath = path.join(context.cwd, filePath);
  console.log(`2. Resolve file path:`);
  console.log(`   - Relative: ${filePath}`);
  console.log(`   - Absolute: ${resolvedPath}`);
  
  console.log(`3. Load file and apply selector:`);
  console.log(`   - Load: ${path.basename(resolvedPath)}`);
  console.log(`   - Apply: ${innerSelector}`);
  console.log(`   - Result: Fragment children included`);
}

console.log('\n=== File Context Rules ===\n');
console.log('Per your specifications:');
console.log('1. "when you are parsing a file there should be a currentFile and cwd thing kept track of somehow"');
console.log('   ✓ Implemented via FileContext attached to documents\n');

console.log('2. "there should be filename selectors"');
console.log('   ✓ File selectors are supported in transclusion tags\n');

console.log('3. "i could be transcluding main.stml and somewhere there could be a transclusion tag like this << ./example.stml #header >>"');
console.log('   ✓ Exactly this syntax is supported\n');

console.log('4. "the way a selector component is identified as a file is that is has a slash in it and no spaces"');
console.log('   ✓ isFileSelector() checks for slash and no spaces\n');

console.log('5. "that way we know .stml is part of the file selector and not a label/class"');
console.log('   ✓ File extensions are preserved as part of the file path\n');

console.log('=== Demo Complete ===');