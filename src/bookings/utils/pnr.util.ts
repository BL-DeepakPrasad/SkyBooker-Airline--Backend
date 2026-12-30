import { randomInt } from 'crypto';

/**
 * PNR alphabet — 31 chars, omitting visually confusable ones:
 *   0 (zero), O (letter), 1 (one), I (letter), L (letter)
 * Prevents user mis-typing when reading a PNR from an email/SMS.
 */
export const PNR_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const PNR_LENGTH = 6;

/**
 * Generate a 6-char alphanumeric PNR.
 * Uses crypto.randomInt — PNRs act as capability tokens
 * (PDF: "Retrieve a booking by PNR without logging in"),
 * so they must not be guessable via Math.random().
 */
export function generatePnr(): string {
  let pnr = '';
  for (let i = 0; i < PNR_LENGTH; i++) {
    pnr += PNR_ALPHABET[randomInt(0, PNR_ALPHABET.length)];
  }
  return pnr;
}

/** Validate a PNR's shape (used when parsing user input). */
export function isValidPnrFormat(pnr: string): boolean {
  if (pnr.length !== PNR_LENGTH) return false;
  for (const ch of pnr) {
    if (!PNR_ALPHABET.includes(ch)) return false;
  }
  return true;
}