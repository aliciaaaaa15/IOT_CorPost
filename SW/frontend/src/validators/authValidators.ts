export type PasswordLevel = 'weak' | 'fair' | 'good' | 'strong';

export interface ValidationResult {
  isValid: boolean;
  errorTitle?: string;
  errorMessage?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function evaluatePassword(password: string): { score: number; level: PasswordLevel } {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;

  const levels: PasswordLevel[] = ['weak', 'weak', 'fair', 'good', 'strong'];
  return { score, level: levels[score] };
}

export function validateLogin(email: string, password: string): ValidationResult {
  if (!email.trim() || !password) {
    return {
      isValid: false,
      errorTitle: 'Missing information',
      errorMessage: 'Please enter your email address and password.',
    };
  }
  if (!isValidEmail(email)) {
    return {
      isValid: false,
      errorTitle: 'Invalid email',
      errorMessage: 'Please enter a valid email address.',
    };
  }
  return { isValid: true };
}

export function validateRegister(
  fullName: string,
  email: string,
  password: string,
  acceptedPrivacy: boolean
): ValidationResult {
  if (!fullName.trim() || !email.trim() || !password) {
    return {
      isValid: false,
      errorTitle: 'Missing information',
      errorMessage: 'Please complete all required fields.',
    };
  }
  if (!isValidEmail(email)) {
    return {
      isValid: false,
      errorTitle: 'Invalid email',
      errorMessage: 'Please enter a valid email address.',
    };
  }
  if (evaluatePassword(password).score < 2) {
    return {
      isValid: false,
      errorTitle: 'Weak password',
      errorMessage: 'Your password must contain at least 8 characters and one number.',
    };
  }
  if (!acceptedPrivacy) {
    return {
      isValid: false,
      errorTitle: 'Consent required',
      errorMessage: 'Please accept the data processing terms to continue.',
    };
  }
  return { isValid: true };
}