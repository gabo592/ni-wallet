import { describe, expect, it } from 'vitest';
import { loginFormSchema, registerFormSchema } from '../schemas';

const valid = {
  displayName: 'Ana',
  email: 'ana@example.com',
  password: 'password-123',
  confirmPassword: 'password-123',
};

describe('registerFormSchema', () => {
  it('trims names without altering passwords', () => {
    const password = ' password-123 ';
    expect(
      registerFormSchema.parse({
        ...valid,
        displayName: ' Ana ',
        password,
        confirmPassword: password,
      }),
    ).toEqual({
      ...valid,
      displayName: 'Ana',
      password,
      confirmPassword: password,
    });
  });

  it.each([
    ['displayName', '   '],
    ['displayName', 'a'.repeat(81)],
    ['email', 'invalid'],
    ['password', 'short'],
    ['confirmPassword', ''],
    ['confirmPassword', 'different-password'],
  ])('rejects invalid %s values: %s', (field, value) => {
    const result = registerFormSchema.safeParse({ ...valid, [field]: value });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues.some((issue) => issue.path[0] === field)).toBe(
        true,
      );
  });

  it('accepts an 80-character name and an 8-character password', () => {
    expect(
      registerFormSchema.safeParse({
        ...valid,
        displayName: 'a'.repeat(80),
        password: '12345678',
        confirmPassword: '12345678',
      }).success,
    ).toBe(true);
  });
});

describe('loginFormSchema', () => {
  it('requires an email and password', () => {
    expect(loginFormSchema.safeParse({ email: '', password: '' }).success).toBe(
      false,
    );
    expect(
      loginFormSchema.safeParse({
        email: valid.email,
        password: valid.password,
      }).success,
    ).toBe(true);
  });
});
