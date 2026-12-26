import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeImageUrl,
  isValidGmail,
  isValidPhone,
  normalizePhone,
  validateRidePostInput,
  validateSignupInput,
} from './validation';
import { filterLiveRides, getInitials, parseSheetsResponse } from './rides';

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

test('validateSignupInput requires name, gmail, phone, and face photo', () => {
  assert.equal(
    validateSignupInput({
      name: 'Kiran Rao',
      email: 'kiran.rao@gmail.com',
      phone: '9876543210',
      photo: SAMPLE_JPEG_DATA_URL,
    }).valid,
    true
  );

  assert.equal(
    validateSignupInput({
      name: 'Kiran Rao',
      email: 'kiran.rao@gmail.com',
      phone: '9876543210',
      photo: '',
    }).valid,
    false
  );

  assert.equal(
    validateSignupInput({
      name: 'Kiran Rao',
      email: 'kiran@college.edu',
      phone: '9876543210',
      photo: SAMPLE_JPEG_DATA_URL,
    }).valid,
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

test('parseSheetsResponse handles empty arrays and flexible Google Sheets column names', () => {
  assert.deepEqual(parseSheetsResponse({ status: 'success', data: [] }), []);

  const parsed = parseSheetsResponse({
    status: 'success',
    data: [
      {
        ID: 'R1',
        Pickup: 'Majestic Bus Stand',
        Drop: 'Electronic City',
        Time: '9:00 AM',
        'Bike Details': 'TVS Jupiter · Helmet included',
        Price: '₹45',
        'Rider Name': 'Meera Nair',
        'Rider Email': 'meera@gmail.com',
        'Rider Phone': '9988776655',
        'Rider Photo': SAMPLE_JPEG_DATA_URL,
        Status: 'available',
      },
      {
        rideId: 'R2',
        pickupLocation: 'HSR Layout',
        dropLocation: 'Silk Board',
        departureTime: '10:30 AM',
        vehicleModel: 'Yulu Miracle',
        contribution: 25,
        hostName: 'Arjun Patel',
        hostEmail: 'arjun@gmail.com',
        hostPhone: '9123456789',
        passengerName: 'Sneha Verma',
        passengerEmail: 'sneha@gmail.com',
        passengerPhone: '9898989898',
        passengerPhoto: 'javascript:alert(1)',
        status: 'booked',
      },
    ],
  });

  assert.equal(parsed.length, 2);
  // Most recent row comes first
  assert.equal(parsed[0].id, 'R2');
  assert.equal(parsed[0].status, 'booked');
  assert.equal(parsed[0].passengerPhoto, undefined); // unsafe scheme stripped
  assert.equal(parsed[0].category, 'ecycle');

  assert.equal(parsed[1].id, 'R1');
  assert.equal(parsed[1].price, 45);
  assert.equal(parsed[1].helmetIncluded, true);
  assert.equal(parsed[1].riderPhoto, SAMPLE_JPEG_DATA_URL);
  assert.equal(parsed[1].category, 'scooter');

  assert.equal(filterLiveRides(parsed, 'majestic', 'all').length, 1);
  assert.equal(filterLiveRides(parsed, '', 'available').length, 1);
  assert.equal(filterLiveRides(parsed, '', 'helmet').length, 1);
  assert.equal(filterLiveRides(parsed, '', 'under50').length, 2);
  assert.equal(getInitials('Meera Nair'), 'MN');
});
