import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Enter your username or email.'),
  password: z.string().min(1, 'Enter your password.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter your ${label}.`)
    .max(40, `${label[0].toUpperCase()}${label.slice(1)} must be 40 characters or fewer.`)
    .regex(/^[\p{L}' -]+$/u, `${label[0].toUpperCase()}${label.slice(1)} can only contain letters, spaces, hyphens and apostrophes.`);

export const registerSchema = z
  .object({
    firstName: name('first name'),
    lastName: name('last name'),
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters.')
      .max(30, 'Username must be 30 characters or fewer.')
      .regex(/^[a-zA-Z0-9_.]+$/, 'Username can only use letters, numbers, dots and underscores.'),
    email: z.string().trim().min(1, 'Enter your email address.').pipe(z.email('Enter a valid email address.')),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be 128 characters or fewer.')
      .regex(/[A-Za-z]/, 'Password must include a letter.')
      .regex(/[0-9]/, 'Password must include a number.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

/** Password rules shown live under the Register password field. The first three are required by `registerSchema`. */
export function passwordChecks(password: string): { label: string; ok: boolean }[] {
  return [
    { label: '8+ characters', ok: password.length >= 8 },
    { label: 'A letter', ok: /[A-Za-z]/.test(password) },
    { label: 'A number', ok: /[0-9]/.test(password) },
    { label: 'Symbol or mixed case', ok: /[^A-Za-z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password)) },
  ];
}
