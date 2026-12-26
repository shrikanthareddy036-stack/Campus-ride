import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCo2SavedGrams, formatDurationTimer, formatInr } from './fare';

test('calculateCo2SavedGrams calculates positive savings across vehicle types', () => {
  assert.equal(calculateCo2SavedGrams('cycle', 10), 1800);
  assert.equal(calculateCo2SavedGrams('ecycle', 10), 1650);
  assert.equal(calculateCo2SavedGrams('scooter', 10), 1250);
  assert.equal(calculateCo2SavedGrams('bike', 10), 950);
});

test('formatDurationTimer formats minutes and hours cleanly', () => {
  assert.equal(formatDurationTimer(65), '01:05');
  assert.equal(formatDurationTimer(3661), '01:01:01');
});

test('formatInr formats Indian rupees cleanly', () => {
  assert.equal(formatInr(50), '₹50');
  assert.equal(formatInr(0), '₹0');
  assert.equal(formatInr(-25), '₹0');
});
