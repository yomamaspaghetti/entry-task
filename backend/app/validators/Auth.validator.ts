import vine from '@vinejs/vine';

export const registerValidator = vine.create({
  username: vine
    .string()
    .trim()
    .minLength(3)
    .maxLength(32)
    .regex(/^[A-Za-z0-9._-]+$/)
    .unique({table: 'users', column: 'username', caseInsensitive: true}),
  password: vine.string().minLength(8).maxLength(128),
});

/** Checks only the shape: a rule that fails here would tell which part of the login was wrong. */
export const loginValidator = vine.create({
  // Postgres refuses U+0000; the empty username matches no user, so the login fails as a wrong one.
  username: vine
    .string()
    .trim()
    .transform((username) => (username.includes('\u0000') ? '' : username)),
  password: vine.string(),
});
