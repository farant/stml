import { Tokenizer } from './src/tokenizer';

const stml = `<a>1</a> <forward (> <) backward > <= middle => <c>3</c>`;
const tokenizer = new Tokenizer(stml);
const tokens = tokenizer.tokenize();

tokens.forEach(token => {
  if (token.type !== 'EOF') {
    console.log(`${token.type}: "${token.value}"${token.captureCount ? `, captureCount: ${token.captureCount}` : ''}`);
  }
});