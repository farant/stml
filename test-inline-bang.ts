import { S } from './src';

const stml = `<p (>Check if <code!>x < 5</code!> is true`;

console.log('Input:', stml);

try {
  const doc = S(stml);
  console.log('\nParsed successfully');
  console.log('Output:', doc.format());
  
  const p = doc.find('p').first();
  const code = doc.find('code').first();
  
  console.log('\nP text:', JSON.stringify(p?.text()));
  console.log('Code text:', JSON.stringify(code?.text()));
  
  console.log('\nDocument structure:');
  console.log('Root children:', doc.document.children.length);
  doc.document.children.forEach((child, i) => {
    console.log(`  Child ${i}: ${child.type} - ${child.type === 'Text' ? (child as any).content : (child as any).tagName}`);
  });
  
} catch (e: any) {
  console.error('Error:', e.message);
  console.error('Stack:', e.stack);
}