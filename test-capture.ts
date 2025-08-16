import { S } from './src';

// Test basic forward capture
try {
  const stml = `<div (><span>hello</span>`;
  console.log('Input:', stml);
  const doc = S(stml);
  console.log('Parsed successfully');
  console.log('Output:', doc.format());
} catch (e: any) {
  console.error('Error:', e.message);
  console.error('Stack:', e.stack);
}

// Test backward capture
try {
  const stml2 = `<a>before</a> <) wrapper >`;
  console.log('\nInput:', stml2);
  const doc2 = S(stml2);
  console.log('Parsed successfully');
  console.log('Output:', doc2.format());
} catch (e: any) {
  console.error('Error:', e.message);
}

// Test sandwich
try {
  const stml3 = `<a>before</a> <= wrapper => <b>after</b>`;
  console.log('\nInput:', stml3);
  const doc3 = S(stml3);
  console.log('Parsed successfully');
  console.log('Output:', doc3.format());
} catch (e: any) {
  console.error('Error:', e.message);
}