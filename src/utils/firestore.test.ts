import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingUpdateData,
  buildGuaranteedUserObject,
  buildRideRequestWriteData,
  buildRideWriteData,
  buildUserDocId,
  formatFriendlyFirestoreError,
  sortRideRequestsNewestFirst,
  sortRidesNewestFirst,
} from './firestoreHelpers';
import { filterRideRequests, normalizeRideDoc, normalizeRideRequestDoc } from './rides';

const SAMPLE_PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';

test('buildUserDocId produces safe deterministic Firestore document IDs', () => {
  assert.equal(buildUserDocId('  Rahul.Sharma@GMAIL.COM '), 'rahul.sharma@gmail.com');
  assert.equal(buildUserDocId('a/b@gmail.com'), 'a_b@gmail.com');
  assert.equal(buildUserDocId('rahul@gmail.com', 'custom-id-123'), 'custom-id-123');
  assert.match(buildUserDocId(''), /^ID_\d+$/);
});

test('buildGuaranteedUserObject always guarantees a non-empty id and strips unsafe photo URLs', () => {
  const user = buildGuaranteedUserObject({
    name: '  Kiran Rao ',
    email: 'KIRAN@GMAIL.COM',
    phone: ' 9876543210 ',
    photo: 'javascript:alert(1)',
  });

  assert.equal(user.id, 'kiran@gmail.com');
  assert.equal(user.name, 'Kiran Rao');
  assert.equal(user.email, 'kiran@gmail.com');
  assert.equal(user.phone, '9876543210');
  assert.equal(user.photo, '');
  assert.ok(user.verifiedAt);
});

test('buildRideWriteData and buildBookingUpdateData format Firestore payloads accurately', () => {
  const rider = buildGuaranteedUserObject({
    name: 'Meera Nair',
    email: 'meera@gmail.com',
    phone: '9988776655',
    photo: SAMPLE_PHOTO,
  });

  const rideDoc = buildRideWriteData(
    {
      pickup: ' Indiranagar Metro ',
      drop: ' Whitefield ',
      time: ' Today 6:00 PM ',
      bikeDetails: ' Honda Activa 6G ',
      category: 'scooter',
      helmetIncluded: true,
      price: 59.6,
    },
    rider,
    '2026-12-26T10:00:00.000Z'
  );

  assert.equal(rideDoc.pickup, 'Indiranagar Metro');
  assert.equal(rideDoc.drop, 'Whitefield');
  assert.equal(rideDoc.price, 60);
  assert.equal(rideDoc.status, 'available');
  assert.equal(rideDoc.riderId, 'meera@gmail.com');
  assert.equal(rideDoc.riderPhoto, SAMPLE_PHOTO);
  assert.equal(rideDoc.createdAt, '2026-12-26T10:00:00.000Z');

  const passenger = buildGuaranteedUserObject({
    name: 'Arjun Patel',
    email: 'arjun@gmail.com',
    phone: '9123456789',
    photo: SAMPLE_PHOTO,
  });
  const booking = buildBookingUpdateData(passenger, '2026-12-26T10:15:00.000Z');
  assert.equal(booking.status, 'booked');
  assert.equal(booking.passengerEmail, 'arjun@gmail.com');
  assert.equal(booking.bookedAt, '2026-12-26T10:15:00.000Z');
});

test('sortRidesNewestFirst orders rides descending by createdAt timestamp', () => {
  const older = normalizeRideDoc('old', {
    pickup: 'A',
    drop: 'B',
    price: 30,
    createdAt: '2026-12-25T08:00:00.000Z',
  });
  const newer = normalizeRideDoc('new', {
    pickup: 'C',
    drop: 'D',
    price: 40,
    createdAt: '2026-12-26T08:00:00.000Z',
  });
  assert.ok(older && newer);
  const sorted = sortRidesNewestFirst([older, newer]);
  assert.equal(sorted[0].id, 'new');
  assert.equal(sorted[1].id, 'old');
});

test('formatFriendlyFirestoreError returns actionable messages for common Firestore and Auth failures', () => {
  assert.match(
    formatFriendlyFirestoreError({ code: 'auth/operation-not-allowed', message: 'disabled' }, 'authenticating'),
    /Google Sign-In/i
  );
  assert.match(
    formatFriendlyFirestoreError({ code: 'permission-denied', message: 'Missing or insufficient permissions.' }, 'loading live rides'),
    /signed in/i
  );
  assert.match(
    formatFriendlyFirestoreError(new Error('Failed to get document because the client is offline.'), 'posting your ride'),
    /internet connection/i
  );
  assert.match(
    formatFriendlyFirestoreError({ code: 'not-found', message: 'database not found' }, 'saving your profile'),
    /campusride-8b559/
  );
  assert.equal(
    formatFriendlyFirestoreError(new Error('This ride has already been booked by another passenger.'), 'booking this ride'),
    'This ride has already been booked by another passenger.'
  );
});

test('ride request payload builder, normalizer, sorter, and filter work cleanly', () => {
  const passenger = buildGuaranteedUserObject(
    { name: 'Priya Singh', email: 'priya@gmail.com', phone: '9876543210' },
    'uid-priya'
  );
  const payload = buildRideRequestWriteData(
    {
      pickup: ' Koramangala 4th Block ',
      drop: ' Manyata Tech Park ',
      time: ' Tomorrow 8:30 AM ',
      preferredVehicle: 'scooter',
      notes: ' Need spare helmet ',
    },
    passenger,
    '2026-12-26T12:00:00.000Z',
    'uid-priya'
  );

  assert.equal(payload.pickup, 'Koramangala 4th Block');
  assert.equal(payload.drop, 'Manyata Tech Park');
  assert.equal(payload.preferredVehicle, 'scooter');
  assert.equal(payload.status, 'open');
  assert.equal(payload.passengerAuthUid, 'uid-priya');

  const reqNew = normalizeRideRequestDoc('req-new', payload);
  const reqOld = normalizeRideRequestDoc('req-old', {
    pickup: 'MG Road',
    drop: 'BTM Layout',
    time: '6:00 PM',
    preferredVehicle: 'bike',
    status: 'fulfilled',
    passengerName: 'Rahul',
    passengerEmail: 'rahul@gmail.com',
    createdAt: '2026-12-25T10:00:00.000Z',
  });

  assert.ok(reqNew && reqOld);
  const sorted = sortRideRequestsNewestFirst([reqOld, reqNew]);
  assert.equal(sorted[0].id, 'req-new');
  assert.equal(filterRideRequests(sorted, '', 'open').length, 1);
  assert.equal(filterRideRequests(sorted, '', 'scooter').length, 1);
  assert.equal(filterRideRequests(sorted, 'manyata', 'all').length, 1);
  assert.equal(filterRideRequests(sorted, '', 'bike').length, 1);
});
