import { S } from './src';

// Temporarily swap capture processors
import * as fs from 'fs';
const captureParserPath = './src/capture-parser.ts';
const captureParserV2Path = './src/capture-parser-v2.ts';

// Backup original
const original = fs.readFileSync(captureParserPath, 'utf-8');
const v2 = fs.readFileSync(captureParserV2Path, 'utf-8');

// Replace with v2
fs.writeFileSync(captureParserPath, v2);

try {
  // Test nested capture
  console.log('Testing nested capture:');
  const nested = `<outer ((>
<inner (>deep text
<span>sibling</span>`;
  const nestedDoc = S(nested);
  console.log(nestedDoc.format());
  
  // Test sequence
  console.log('\nTesting sequence:');
  const sequence = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;
  const seqDoc = S(sequence);
  console.log(seqDoc.format());
} finally {
  // Restore original
  fs.writeFileSync(captureParserPath, original);
}