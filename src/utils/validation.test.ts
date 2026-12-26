import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeImageUrl,
  isValidGmail,
  isValidPhone,
  normalizePhone,
  validateRidePostInput,
  validateRideRequestInput,
  validateSignupInput,
} from './validation';
import { filterLiveRides, getInitials, normalizeRideDoc } from './rides';

const SAMPLE_JPEG_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';

test('isValidGmail accepts standard @gmail.com emails and rejects college/other domains', () => {
  assert.equal(isValidGmail('rahul.sharma@gmail.com'), true);
  assert.equal(isValidGmail('  Priya99@GMAIL.COM  '), true);
  assert.equal(isValidGmail('student@iitb.ac.in'), false);
  assert.equal(isValidGmail('someone@yahoo.com'), false);
  assert.equal(isValidGmail('invalid'), false);
});

test('isValidPhone accepts 10 to 13 digit numbers', () => {
  assert.equal(isValidPhone('9876543210'), true);
  assert.equal(isValidPhone('+91 98765 43210'), true);
  assert.equal(isValidPhone('12345'), false);
  assert.equal(normalizePhone('+91 98765-43210'), '+919876543210');
});

test('isSafeImageUrl allows base64 JPEG/PNG/WebP and https URLs only', () => {
  assert.equal(isSafeImageUrl(SAMPLE_JPEG_DATA_URL), true);
  assert.equal(isSafeImageUrl('https://example.com/avatar.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeImageUrl(''), false);
});

test('validateSignupInput does not require face photo or phone for Google Sign-In', () => {
  assert.equal(
    validateSignupInput({
      name: 'Kiran Rao',
      email: 'kiran.rao@gmail.com',
      phone: '',
      photo: '',
    }).valid,
    true
  );

  assert.equal(
    validateSignupInput({
      name: 'Kiran Rao',
      email: 'kiran@college.edu',
      phone: '9876543210',
    }).valid,
    true
  );

  assert.equal(
    validateSignupInput({
      name: 'Kiran Rao',
      email: 'not-an-email',
      phone: '9876543210',
    }).valid,
    false
  );

  assert.equal(
    validateSignupInput(
      {
        name: 'Kiran Rao',
        email: 'kiran.rao@gmail.com',
        phone: '9876543210',
        photo: '',
      },
      { requirePhoto: true }
    ).valid,
    false
  );
});

test('validateRidePostInput validates open pickup, drop, time, bike details, and price', () => {
  assert.equal(
    validateRidePostInput({
      pickup: 'Indiranagar Metro',
      drop: 'Whitefield',
      time: 'Today 6:00 PM',
      bikeDetails: 'Honda Activa 6G',
      price: 60,
    }).valid,
    true
  );

  assert.equal(
    validateRidePostInput({
      pickup: '',
      drop: 'Whitefield',
      time: 'Today 6:00 PM',
      bikeDetails: 'Activa',
      price: 60,
    }).valid,
    false
  );

  assert.equal(
    validateRidePostInput({
      pickup: 'MG Road',
      drop: 'Koramangala',
      time: 'Now',
      bikeDetails: 'Ather 450X',
      price: -10,
    }).valid,
    false
  );
});

test('validateRideRequestInput requires pickup, drop, and desired departure time', () => {
  assert.equal(
    validateRideRequestInput({
      pickup: 'HSR Layout',
      drop: 'Indiranagar',
      time: 'Today 5:30 PM',
    }).valid,
    true
  );
  assert.equal(
    validateRideRequestInput({
      pickup: '',
      drop: 'Indiranagar',
      time: 'Today 5:30 PM',
    }).valid,
    false
  );
  assert.equal(
    validateRideRequestInput({
      pickup: 'HSR Layout',
      drop: 'Indiranagar',
      time: '',
    }).valid,
    false
  );
});

test('normalizeRideDoc handles Firestore ride documents and timestamps cleanly', () => {
  assert.equal(normalizeRideDoc('empty', {}), null);

  const r1 = normalizeRideDoc('R1', {
    pickup: 'Majestic Bus Stand',
    drop: 'Electronic City',
    time: '9:00 AM',
    bikeDetails: 'TVS Jupiter · Helmet included',
    helmetIncluded: true,
    price: 45,
    riderName: 'Meera Nair',
    riderEmail: 'meera@gmail.com',
    riderPhone: '9988776655',
    riderPhoto: SAMPLE_JPEG_DATA_URL,
    status: 'available',
    createdAt: { toDate: () => new Date('2026-12-20T09:00:00.000Z') },
  });

  const r2 = normalizeRideDoc('R2', {
    pickup: 'HSR Layout',
    drop: 'Silk Board',
    time: '10:30 AM',
    bikeDetails: 'Yulu Miracle',
    price: 25,
    riderName: 'Arjun Patel',
    riderEmail: 'arjun@gmail.com',
    riderPhone: '9123456789',
    passengerName: 'Sneha Verma',
    passengerEmail: 'sneha@gmail.com',
    passengerPhone: '9898989898',
    passengerPhoto: 'javascript:alert(1)',
    status: 'booked',
    createdAt: '2026-12-21T10:30:00.000Z',
  });

  assert.ok(r1);
  assert.ok(r2);
  const parsed = [r2, r1];

  assert.equal(parsed[0].id, 'R2');
  assert.equal(parsed[0].status, 'booked');
  assert.equal(parsed[0].passengerPhoto, undefined); // unsafe scheme stripped
  assert.equal(parsed[0].category, 'ecycle');

  assert.equal(parsed[1].id, 'R1');
  assert.equal(parsed[1].price, 45);
  assert.equal(parsed[1].helmetIncluded, true);
  assert.equal(parsed[1].riderPhoto, SAMPLE_JPEG_DATA_URL);
  assert.equal(parsed[1].category, 'scooter');
  assert.equal(parsed[1].createdAt, '2026-12-20T09:00:00.000Z');

  assert.equal(filterLiveRides(parsed, 'majestic', 'all').length, 1);
  assert.equal(filterLiveRides(parsed, '', 'available').length, 1);
  assert.equal(filterLiveRides(parsed, '', 'helmet').length, 1);
  assert.equal(filterLiveRides(parsed, '', 'under50').length, 2);
  assert.equal(getInitials('Meera Nair'), 'MN');
});
