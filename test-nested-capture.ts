import { S } from './src';

const stml = `<outer ((>
<inner (>deep text
<span>sibling</span>`;

console.log('Input:', stml);

try {
  const doc = S(stml);
  console.log('\nParsed successfully');
  console.log('Output:', doc.format());
  
  const outer = doc.find('outer').first();
  const inner = outer?.find('inner').first();
  
  console.log('\nOuter element:', outer ? 'found' : 'not found');
  console.log('Inner element:', inner ? 'found' : 'not found');
  console.log('Inner text:', inner?.text());
  console.log('Span in outer:', outer?.find('span').length);
  
} catch (e: any) {
  console.error('Error:', e.message);
}