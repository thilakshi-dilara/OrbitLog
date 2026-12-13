import { loginSchema, registerSchema, type RegisterFormValues } from '../features/auth/validation';

const valid: RegisterFormValues = {
  firstName: 'Ada',
  lastName: "O'Neil",
  username: 'ada.space_01',
  email: 'ada@example.com',
  password: 'orbit2026',
  confirmPassword: 'orbit2026',
};

/** Returns the first error message for each invalid field. */
function errorsFor(values: Partial<RegisterFormValues>) {
  const result = registerSchema.safeParse({ ...valid, ...values });
  if (result.success) return {};
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) errors[issue.path.join('.')] ??= issue.message;
  return errors;
}

describe('registration validation', () => {
  it('accepts a complete, valid registration', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('trims whitespace before validating', () => {
    const result = registerSchema.parse({ ...valid, username: '  ada.space_01  ', email: ' ada@example.com ' });
    expect(result.username).toBe('ada.space_01');
    expect(result.email).toBe('ada@example.com');
  });

  it('reports a readable message for each required field left empty', () => {
    const errors = errorsFor({ firstName: '  ', lastName: '', email: '' });
    expect(errors.firstName).toBe('Enter your first name.');
    expect(errors.lastName).toBe('Enter your last name.');
    expect(errors.email).toBe('Enter your email address.');
  });

  it('rejects an invalid email address and username characters', () => {
    expect(errorsFor({ email: 'ada@' }).email).toBe('Enter a valid email address.');
    expect(errorsFor({ username: 'ada space' }).username).toMatch(/letters, numbers, dots and underscores/);
    expect(errorsFor({ username: 'ab' }).username).toBe('Username must be at least 3 characters.');
  });

  it('requires a password of 8+ characters with a letter and a number', () => {
    expect(errorsFor({ password: 'abc1', confirmPassword: 'abc1' }).password).toBe(
      'Password must be at least 8 characters.',
    );
    expect(errorsFor({ password: 'abcdefgh', confirmPassword: 'abcdefgh' }).password).toBe(
      'Password must include a number.',
    );
  });

  it('flags mismatched passwords on the confirm field', () => {
    expect(errorsFor({ confirmPassword: 'orbit2027' })).toEqual({ confirmPassword: 'Passwords do not match.' });
  });
});

describe('login validation', () => {
  it('requires both username and password', () => {
    const result = loginSchema.safeParse({ username: ' ', password: '' });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Enter your username or email.',
      'Enter your password.',
    ]);
  });
});
