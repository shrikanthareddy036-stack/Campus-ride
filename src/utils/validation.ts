export interface SignupValidationInput {
  name: string;
  email: string;
  phone: string;
  photo: string;
}

export interface RidePostValidationInput {
  pickup: string;
  drop: string;
  time: string;
  bikeDetails: string;
  price: number;
}

export function isValidGmail(email: string): boolean {
  const cleaned = email.trim().toLowerCase();
  return /^[^\s@]+@gmail\.com$/.test(cleaned);
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '').trim();
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function isSafeImageUrl(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateSignupInput(
  input: SignupValidationInput,
  requirePhoto = true
): { valid: boolean; error?: string } {
  if (input.name.trim().length < 2) {
    return { valid: false, error: 'Please enter your full name.' };
  }
  if (!isValidGmail(input.email)) {
    return { valid: false, error: 'Please enter a valid @gmail.com address.' };
  }
  if (!isValidPhone(input.phone)) {
    return { valid: false, error: 'Please enter a valid 10-digit phone number.' };
  }
  if (requirePhoto && !isSafeImageUrl(input.photo)) {
    return { valid: false, error: 'Please capture or upload a clear face photo.' };
  }
  return { valid: true };
}

export function validateRidePostInput(
  input: RidePostValidationInput
): { valid: boolean; error?: string } {
  if (input.pickup.trim().length < 2) {
    return { valid: false, error: 'Enter a pickup location.' };
  }
  if (input.drop.trim().length < 2) {
    return { valid: false, error: 'Enter a drop location.' };
  }
  if (input.time.trim().length < 2) {
    return { valid: false, error: 'Specify your departure time.' };
  }
  if (input.bikeDetails.trim().length < 2) {
    return { valid: false, error: 'Add your bike or scooter details.' };
  }
  if (!Number.isFinite(input.price) || input.price < 0 || input.price > 5000) {
    return { valid: false, error: 'Enter a valid price/contribution in ₹ (0–5000).' };
  }
  return { valid: true };
}
