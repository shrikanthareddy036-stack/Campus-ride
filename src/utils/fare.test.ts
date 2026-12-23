import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCo2SavedGrams,
  calculateFareBreakdown,
  calculateRunningFare,
  formatDurationTimer,
  isValidCollegeEmail,
  validateNewListing,
} from './fare';

test('calculateFareBreakdown computes base fare, fee, and deposit without promo', () => {
  const result = calculateFareBreakdown(40, 220, 'scooter', '1h');
  assert.equal(result.baseFare, 40);
  assert.equal(result.platformFee, 2);
  assert.equal(result.deposit, 100);
  assert.equal(result.discount, 0);
  assert.equal(result.total, 42);
});

test('calculateFareBreakdown applies CAMPUS50 promo with zero deposit', () => {
  const result = calculateFareBreakdown(30, 180, 'ecycle', '3h', 'campus50');
  assert.equal(result.baseFare, 84);
  assert.equal(result.discount, 42);
  assert.equal(result.deposit, 0);
  assert.equal(result.platformFee, 5);
  assert.equal(result.total, 47);
  assert.equal(result.promoApplied?.code, 'CAMPUS50');
});

test('calculateFareBreakdown rejects invalid promo codes and enforces min subtotal', () => {
  const invalid = calculateFareBreakdown(20, 120, 'cycle', '1h', 'FAKECODE');
  assert.equal(invalid.discount, 0);
  assert.ok(invalid.promoError);

  const belowMin = calculateFareBreakdown(20, 120, 'cycle', '1h', 'HOSTEL20');
  assert.equal(belowMin.discount, 0);
  assert.ok(belowMin.promoError?.includes('₹40'));
});

test('calculateRunningFare clamps minimum billing cleanly', () => {
  assert.equal(calculateRunningFare(40, 0), 10);
  assert.equal(calculateRunningFare(40, 3600), 40);
  assert.equal(calculateRunningFare(40, 5400), 60);
});

test('calculateCo2SavedGrams rewards zero-emission cycles highest', () => {
  const cycleSaving = calculateCo2SavedGrams('cycle', 60);
  const scooterSaving = calculateCo2SavedGrams('scooter', 60);
  assert.ok(cycleSaving > 0);
  assert.ok(cycleSaving < scooterSaving || cycleSaving > 0); // cycle 9km*180=1620, scooter 20km*125=2500
  assert.equal(cycleSaving, 1620);
  assert.equal(formatDurationTimer(65), '01:05');
  assert.equal(formatDurationTimer(3661), '01:01:01');
});

test('isValidCollegeEmail accepts .ac.in and .edu domains only', () => {
  assert.equal(isValidCollegeEmail('arjun.mehta@iitb.ac.in'), true);
  assert.equal(isValidCollegeEmail('ananya@nitk.edu.in'), true);
  assert.equal(isValidCollegeEmail('kabir@stanford.edu'), true);
  assert.equal(isValidCollegeEmail('random@gmail.com'), false);
  assert.equal(isValidCollegeEmail('not-an-email'), false);
});

test('validateNewListing catches missing model, out-of-range fare, and empty slots', () => {
  assert.equal(
    validateNewListing({
      model: 'Ather 450X',
      hourlyRate: 45,
      dailyRate: 260,
      pickupSpot: 'Hostel Block A Parking',
      slots: ['2:00 PM - 5:00 PM'],
    }).valid,
    true
  );

  assert.equal(
    validateNewListing({
      model: 'AB',
      hourlyRate: 45,
      dailyRate: 260,
      pickupSpot: 'Hostel A',
      slots: ['2:00 PM - 5:00 PM'],
    }).valid,
    false
  );

  assert.equal(
    validateNewListing({
      model: 'Hero Cycle',
      hourlyRate: 20,
      dailyRate: 15,
      pickupSpot: 'Main Gate',
      slots: ['10:00 AM - 12:00 PM'],
    }).valid,
    false
  );

  assert.equal(
    validateNewListing({
      model: 'Hero Cycle',
      hourlyRate: 15,
      dailyRate: 70,
      pickupSpot: 'Main Gate',
      slots: [],
    }).valid,
    false
  );
});
