import { S } from './src';

const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;
console.log('Input:', stml);

const doc = S(stml);
console.log('\nFormatted:');
console.log(doc.format());

const middle = doc.find('middle').first();
console.log('\nMiddle element found:', !!middle);
if (middle) {
  console.log('Middle children:', middle.children().length);
  middle.children().each((el, i) => {
    const node = el as any;
    console.log(`  - ${node.tagName || node.content}`);
  });
}