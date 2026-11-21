// cell.mjs — RedactSeal's three answers for the birth check (seed.json, genome/).
//
// judge  RedactSeal's own disclosure check (kernel.mjs, verifyReveal). A disclosure of what was removed from a sealed
//        redaction is verified when the kernel finds every marker, every pinned length, every position and the
//        recomputed hash chain equal to the seal; unverified when it gives the verdict valid:false. The birth check's
//        cases are the kernel's own test document, sealed: revealing "Alice", "Bob" and "555-1234" verifies; revealing
//        "Aline" in place of "Alice" (same length, so only the seal can catch it) does not. Refused when the input is
//        not a disclosure the kernel can read.
// lane   either of the kernel's two inputs: a document and the spans to remove (seal says ok), or a sealed redaction
//        and a disclosure to check (verifyReveal says ok). A request to show what was removed without the original
//        is out of lane and goes to Kar: RedactSeal proves a disclosure, it never recovers one.
import { seal, verifyReveal } from '../kernel.mjs';

const isObj = (v) => v !== null && typeof v === 'object';
const check = (i) => verifyReveal(i.redacted, i.positions, i.revealed, i.seal);

export async function judge(input) {
  if (!isObj(input)) return 'refused';
  const r = check(input);
  if (r.ok !== true) return 'refused';
  return r.valid === true ? 'verified' : 'unverified';
}

export async function inLane(input) {
  return isObj(input) && (seal(input.text, input.spans).ok === true || check(input).ok === true);
}

// health: RedactSeal cannot see its page's visitors or its callers from inside the repository, so it says so
export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
