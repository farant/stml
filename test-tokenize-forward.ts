import { Tokenizer, TokenType } from './src/tokenizer';

const tests = [
  `<forward (>`,
  `<forward(>`,
  `<forward ( >`,
];

for (const test of tests) {
  console.log(`\nTokenizing: "${test}"`);
  const tokenizer = new Tokenizer(test);
  const tokens = tokenizer.tokenize();
  for (const token of tokens) {
    if (token.type !== TokenType.EOF) {
      console.log(`  ${token.type}: "${token.value}"${token.captureCount ? `, captureCount: ${token.captureCount}` : ''}`);
    }
  }
}