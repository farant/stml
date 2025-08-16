// Debug the calculation for sequence test
const children = [
  { type: 'Element', name: 'a' },
  { type: 'Element', name: 'forward', __forwardCapture: 1 },
  { type: 'Element', name: 'backward', __backwardCapture: 1 },
  { type: 'Element', name: 'middle', __sandwichCapture: true },
  { type: 'Element', name: 'c' }
];

// Simulating forward's calculation at index 1
const i = 1;
const captureCount = 1;

let rawSiblingsNeeded = 0;
let effectiveCount = 0;
let idx = i + 1;

console.log('Starting calculation for forward (captureCount=1)');

while (idx < children.length && effectiveCount < captureCount) {
  const sib = children[idx]!;
  console.log(`  Checking index ${idx}: ${sib.name}`);
  
  // This is a non-comment sibling
  rawSiblingsNeeded++;
  effectiveCount++;
  console.log(`    Added to raw siblings, effectiveCount=${effectiveCount}`);
  
  // Check if this sibling will consume additional siblings
  if (sib.__forwardCapture) {
    const consumeCount = sib.__forwardCapture;
    console.log(`    This element will consume ${consumeCount} more siblings`);
    // Count how many siblings this will consume
    let consumed = 0;
    let scanIdx = idx + 1;
    while (scanIdx < children.length && consumed < consumeCount) {
      consumed++;
      rawSiblingsNeeded++;
      scanIdx++;
    }
    idx = scanIdx;
  } else {
    idx++;
  }
}

console.log(`\nResult: rawSiblingsNeeded=${rawSiblingsNeeded}`);
console.log('Will process indices:', i + 1, 'to', i + rawSiblingsNeeded);