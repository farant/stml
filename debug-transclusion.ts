import { parseStmlFileSync, S } from './src';
import * as path from 'path';

const testFilesDir = path.join(process.cwd(), 'test-files');

// First test - parse the header file directly
console.log('=== Parsing header.stml directly ===');
const headerDoc = parseStmlFileSync(path.join(testFilesDir, 'header.stml'));
const headerStml = S(headerDoc);

console.log('Header fragment #header:');
const headerFragment = headerStml.find('#header');
console.log('Found:', headerFragment.length, 'fragments');
console.log('Inner HTML:', headerFragment.innerHTML());
console.log();

console.log('Sidebar element:');
const sidebar = headerStml.find('.sidebar');
console.log('Found:', sidebar.length, 'elements');
console.log('Outer HTML:', sidebar.outerHTML());
console.log();

// Now test transclusion
console.log('=== Testing transclusion from main.stml ===');
const mainDoc = parseStmlFileSync(path.join(testFilesDir, 'main.stml'));
const mainStml = S(mainDoc);

console.log('Before expansion:');
const headerEl = mainStml.find('header').first();
if (headerEl) {
  console.log(headerEl.outerHTML());
}
console.log();

console.log('After expansion:');
const expanded = mainStml.expandTransclusions();
const expandedHeader = expanded.find('header').first();
if (expandedHeader) {
  console.log(expandedHeader.outerHTML());
}
console.log();

// Check what's happening with the sidebar transclusion
console.log('=== Sidebar transclusion ===');
const layoutDiv = expanded.find('div[labels="layout"]').first();
if (layoutDiv) {
  console.log('Layout div content (first 500 chars):');
  console.log(layoutDiv.innerHTML().substring(0, 500));
}