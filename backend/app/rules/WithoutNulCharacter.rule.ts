import vine from '@vinejs/vine';

/** Postgres refuses text holding U+0000, so such a value would fail at the insert with a 500. */
export default vine.createRule((value, _options, field) => {
  if (typeof value === 'string' && value.includes('\u0000')) {
    field.report(
      'The {{ field }} field must not contain a NUL character',
      'withoutNulCharacter',
      field
    );
  }
});
