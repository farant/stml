/**
 * Generate a UUID v4 (random UUID) in uppercase
 * Format: XXXXXXXX-XXXX-4XXX-YXXX-XXXXXXXXXXXX
 * where X is any hexadecimal digit and Y is one of 8, 9, A, or B
 */
export function generateUUID(): string {
  // Use crypto.randomUUID if available (Node.js 14.17+, modern browsers)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().toUpperCase();
  }
  
  // Fallback implementation for older environments
  const hexDigits = '0123456789ABCDEF';
  let uuid = '';
  
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) {
      uuid += '-';
    } else if (i === 14) {
      uuid += '4'; // Version 4
    } else if (i === 19) {
      // Variant bits: 10xx (8, 9, A, or B)
      uuid += hexDigits[(Math.random() * 4) | 8];
    } else {
      uuid += hexDigits[Math.floor(Math.random() * 16)];
    }
  }
  
  return uuid;
}