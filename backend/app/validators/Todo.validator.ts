import vine from '@vinejs/vine';
import withoutNulCharacter from '@/app/rules/WithoutNulCharacter.rule';

export const createTodoValidator = vine.create({
  title: vine.string().trim().minLength(1).maxLength(255).use(withoutNulCharacter()),
  // The body parser turns an empty string into null, so null arrives for "no description".
  description: vine
    .string()
    .trim()
    .maxLength(5000)
    .use(withoutNulCharacter())
    .nullable()
    .optional(),
});

export const updateTodoValidator = vine.create({
  // The body parser turns an empty title into null, which `optional` alone would skip as absent.
  title: vine
    .string()
    .trim()
    .minLength(1)
    .maxLength(255)
    .use(withoutNulCharacter())
    .optional()
    .requiredWhen((field) => field.value === null),
  description: vine
    .string()
    .trim()
    .maxLength(5000)
    .use(withoutNulCharacter())
    .nullable()
    .optional(),
  // `optional` alone would skip a null as absent and answer 200 with nothing changed.
  completed: vine
    .boolean({strict: true})
    .optional()
    .requiredWhen((field) => field.value === null),
});
