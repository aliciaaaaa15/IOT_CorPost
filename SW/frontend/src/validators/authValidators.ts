export type PasswordLevel = 'weak' | 'fair' | 'good' | 'strong';

export interface ValidationResult {
  isValid: boolean;
  errorTitle?: string;
  errorMessage?: string;
}

const EMAIL_RULES = {
  minLength: 5,
  maxLength: 254,
  pattern: /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/,
};

const USERNAME_RULES = {
  minLength: 3,
  maxLength: 30,
  pattern: /^[A-Za-zÀ-ÖØ-öø-ÿ0-9_-]+$/,
};

const PASSWORD_RULES = {
  minLength: 8,
  maxLength: 64,
  pattern: /^[^\s]+$/,
};

function hasControlCharacters(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || (code >= 127 && code <= 159)) {
      return true;
    }
  }
  return false;
}

function hasWhitespace(value: string): boolean {
  return /\s/.test(value);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  if (normalized.length < EMAIL_RULES.minLength) return false;
  if (normalized.length > EMAIL_RULES.maxLength) return false;
  if (hasControlCharacters(normalized) || hasWhitespace(normalized)) return false;
  return EMAIL_RULES.pattern.test(normalized);
}

export function validateUsername(userName: string): ValidationResult {
  const trimmed = userName.trim();
  if (!trimmed) {
    return {
      isValid: false,
      errorTitle: 'Missing information',
      errorMessage: 'Username cannot be empty.',
    };
  }
  if (trimmed.length < USERNAME_RULES.minLength) {
    return {
      isValid: false,
      errorTitle: 'Invalid username',
      errorMessage: `Username must contain at least ${USERNAME_RULES.minLength} characters.`,
    };
  }
  if (trimmed.length > USERNAME_RULES.maxLength) {
    return {
      isValid: false,
      errorTitle: 'Invalid username',
      errorMessage: `Username cannot exceed ${USERNAME_RULES.maxLength} characters.`,
    };
  }
  if (hasControlCharacters(trimmed)) {
    return {
      isValid: false,
      errorTitle: 'Invalid username',
      errorMessage: 'Username contains invalid control characters.',
    };
  }
  if (hasWhitespace(trimmed)) {
    return {
      isValid: false,
      errorTitle: 'Invalid username',
      errorMessage: 'Username cannot contain spaces.',
    };
  }
  if (!USERNAME_RULES.pattern.test(trimmed)) {
    return {
      isValid: false,
      errorTitle: 'Invalid username',
      errorMessage:
        'Username can only contain letters, numbers, underscores (_), and hyphens (-).',
    };
  }
  return { isValid: true };
}

export function validatePassword(password: string): ValidationResult {
  if (!password) {
    return {
      isValid: false,
      errorTitle: 'Missing information',
      errorMessage: 'Password cannot be empty.',
    };
  }
  if (password.length < PASSWORD_RULES.minLength) {
    return {
      isValid: false,
      errorTitle: 'Invalid password',
      errorMessage: `Password must contain at least ${PASSWORD_RULES.minLength} characters.`,
    };
  }
  if (password.length > PASSWORD_RULES.maxLength) {
    return {
      isValid: false,
      errorTitle: 'Invalid password',
      errorMessage: `Password cannot exceed ${PASSWORD_RULES.maxLength} characters.`,
    };
  }
  if (hasControlCharacters(password)) {
    return {
      isValid: false,
      errorTitle: 'Invalid password',
      errorMessage: 'Password contains invalid control characters.',
    };
  }
  if (hasWhitespace(password)) {
    return {
      isValid: false,
      errorTitle: 'Invalid password',
      errorMessage: 'Password cannot contain spaces.',
    };
  }
  if (!PASSWORD_RULES.pattern.test(password)) {
    return {
      isValid: false,
      errorTitle: 'Invalid password',
      errorMessage: 'Password contains invalid characters.',
    };
  }
  return { isValid: true };
}

export function evaluatePassword(password: string): { score: number; level: PasswordLevel } {
  let score = 0;
  if (password.length >= PASSWORD_RULES.minLength && password.length <= PASSWORD_RULES.maxLength) {
    score++;
  }
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;

  const levels: PasswordLevel[] = ['weak', 'weak', 'fair', 'good', 'strong'];
  return { score, level: levels[score] };
}

export function validateLogin(email: string, password: string): ValidationResult {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !password) {
    return {
      isValid: false,
      errorTitle: 'Missing information',
      errorMessage: 'Please enter your email address and password.',
    };
  }
  if (!isValidEmail(normalizedEmail)) {
    return {
      isValid: false,
      errorTitle: 'Invalid email',
      errorMessage: 'Please enter a valid email address.',
    };
  }
  return { isValid: true };
}

export function validateRegister(
  userName: string,
  email: string,
  password: string,
  acceptedPrivacy: boolean
): ValidationResult {
  const usernameCheck = validateUsername(userName);
  if (!usernameCheck.isValid) {
    return usernameCheck;
  }

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return {
      isValid: false,
      errorTitle: 'Missing information',
      errorMessage: 'Email cannot be empty.',
    };
  }
  if (!isValidEmail(normalizedEmail)) {
    return {
      isValid: false,
      errorTitle: 'Invalid email',
      errorMessage: 'Please enter a valid email address.',
    };
  }

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.isValid) {
    return passwordCheck;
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