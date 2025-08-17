/**
 * Check if text should be split at a tag position.
 * Tags at line start (even indented) create new siblings.
 */
export function shouldSplitTextAtTag(text: string, tagPosition: number): boolean {
  // Find the last newline before the tag
  let lastNewline = -1;
  for (let i = tagPosition - 1; i >= 0; i--) {
    if (text[i] === '\n') {
      lastNewline = i;
      break;
    }
  }
  
  // If no newline, tag is not at line start
  if (lastNewline === -1) {
    return false;
  }
  
  // Check if there's only whitespace between newline and tag
  for (let i = lastNewline + 1; i < tagPosition; i++) {
    if (text[i] !== ' ' && text[i] !== '\t') {
      return false;
    }
  }
  
  return true;
}