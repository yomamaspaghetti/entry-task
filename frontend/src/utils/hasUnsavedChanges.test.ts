import {hasUnsavedChanges} from '@/utils/hasUnsavedChanges';

const saved = {title: 'Buy milk', description: 'Two litres'};

test('a draft equal to the saved values has no unsaved changes', () => {
  expect(hasUnsavedChanges({title: 'Buy milk', description: 'Two litres'}, saved)).toBe(false);
});

test('a changed title is an unsaved change', () => {
  expect(hasUnsavedChanges({title: 'Buy bread', description: 'Two litres'}, saved)).toBe(true);
});

test('a changed description is an unsaved change', () => {
  expect(hasUnsavedChanges({title: 'Buy milk', description: 'One litre'}, saved)).toBe(true);
});

test('a cleared description is an unsaved change', () => {
  expect(hasUnsavedChanges({title: 'Buy milk', description: ''}, saved)).toBe(true);
});

test('spaces around the draft values are not a change, since saving trims them', () => {
  expect(hasUnsavedChanges({title: '  Buy milk ', description: 'Two litres\n'}, saved)).toBe(false);
});

test('spaces inside a value are a change', () => {
  expect(hasUnsavedChanges({title: 'Buy  milk', description: 'Two litres'}, saved)).toBe(true);
});
