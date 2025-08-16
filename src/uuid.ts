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

/**
 * Generate a Nano ID with 21 characters formatted as XXX-XXX-XXX (7-7-7)
 * Uses only 0-9 and A-Z (no lowercase)
 * Excludes 'O' to avoid confusion with '0'
 * Total alphabet size: 35 characters (10 digits + 25 letters)
 * @param formatted - If true (default), returns with dashes. If false, returns raw 21 chars.
 */
export function generateNanoId(formatted: boolean = true): string {
  // Alphabet: 0-9 and A-Z excluding O
  // This gives us 35 characters total for good entropy
  const alphabet = '0123456789ABCDEFGHIJKLMNPQRSTUVWXYZ';
  let nid = '';
  
  // Generate 21 random characters
  for (let i = 0; i < 21; i++) {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      // Use crypto for better randomness if available
      const array = new Uint8Array(1);
      crypto.getRandomValues(array);
      nid += alphabet[array[0]! % alphabet.length];
    } else {
      // Fallback to Math.random
      nid += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  
  // Format with dashes if requested (7-7-7 pattern)
  if (formatted && nid.length === 21) {
    return `${nid.slice(0, 7)}-${nid.slice(7, 14)}-${nid.slice(14, 21)}`;
  }
  
  return nid;
}

/**
 * Format or normalize a NanoID to have dashes in 7-7-7 pattern
 * @param nid - The NanoID to format (with or without existing dashes)
 * @returns The formatted NanoID with dashes, or original if not 21 chars total
 */
export function formatNanoId(nid: string): string {
  // Remove any existing dashes first
  const clean = nid.replace(/-/g, '');
  
  // If it's exactly 21 characters, format it
  if (clean.length === 21) {
    return `${clean.slice(0, 7)}-${clean.slice(7, 14)}-${clean.slice(14, 21)}`;
  }
  
  // Otherwise return as-is (might be a custom format or invalid length)
  return nid;
}