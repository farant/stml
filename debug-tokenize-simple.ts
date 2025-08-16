import { Tokenizer } from './src/tokenizer';

const stml = `<forward (> <) backward >`;
const tokenizer = new Tokenizer(stml);
const tokens = tokenizer.tokenize();

tokens.forEach(token => {
  if (token.type !== 'EOF') {
    console.log(`${token.type}: "${token.value}"${token.captureCount ? `, captureCount: ${token.captureCount}` : ''}`);
  }
});