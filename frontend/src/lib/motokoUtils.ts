/**
 * Utility functions to safely parse and normalize data returned by Motoko canisters via Candid.
 */

import { Principal } from '@dfinity/principal';

/**
 * Motoko optionals are represented in Candid as an array of length 0 or 1.
 * e.g., `?Text` -> `[]` or `["value"]`
 * This function unwraps them into a standard TypeScript `T | null`.
 */
export function unwrapMotokoOptional<T>(opt: [] | [T] | undefined | null): T | null {
  if (!opt) return null;
  if (Array.isArray(opt)) {
    return opt.length > 0 ? opt[0] : null;
  }
  return null;
}

/**
 * Motoko optionals are represented in Candid as an array of length 0 or 1.
 * This wraps a TypeScript value back into a Motoko Optional array.
 */
export function wrapMotokoOptional<T>(val: T | null | undefined): [] | [T] {
  if (val === null || val === undefined) {
    return [];
  }
  return [val];
}

/**
 * Motoko Timestamps are often `Int` (Nanoseconds since Epoch), 
 * which arrive in TypeScript as `bigint`.
 * This function safely converts them to standard JavaScript Date objects.
 */
export function parseMotokoTimestamp(ts: bigint | number | string | undefined | null): Date | null {
  if (ts === null || ts === undefined) return null;
  
  try {
    if (typeof ts === 'bigint') {
      // Convert nanoseconds to milliseconds
      return new Date(Number(ts / 1000000n));
    }
    if (typeof ts === 'number') {
      // Assume milliseconds if it's already a number
      return new Date(ts);
    }
    if (typeof ts === 'string') {
      return new Date(ts);
    }
    return null;
  } catch (e) {
    console.error("Failed to parse Motoko timestamp:", ts);
    return null;
  }
}

/**
 * Safely parses a Principal to a string, handling raw strings or Principal objects.
 */
export function parsePrincipalToString(p: Principal | string | undefined | null): string {
  if (!p) return "";
  if (typeof p === 'string') return p;
  if (typeof (p as any).toText === 'function') return (p as any).toText();
  return String(p);
}
