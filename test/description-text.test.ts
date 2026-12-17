import { test } from 'node:test';
import assert from 'node:assert/strict';
import { descriptionParts, descriptionText } from '../src/shared/description-text.ts';

test('keeps line breaks and turns a web address into a link part', { meta: { verifies: ['S-5KYFXK'] } }, () => {
  const parts = descriptionParts('Agenda<br>See https://example.com/agenda');
  assert.deepEqual(parts, [
    { text: 'Agenda\nSee ', href: null },
    { text: 'https://example.com/agenda', href: 'https://example.com/agenda' },
  ]);
});

test('shows markup as text and keeps no element of it', { meta: { verifies: ['S-0ANPRE'] } }, () => {
  assert.deepEqual(descriptionParts('Hi &lt;img src=x onerror=alert(1)&gt;<img src=x onerror=alert(1)>'), [
    { text: 'Hi <img src=x onerror=alert(1)>', href: null },
  ]);
});

test('keeps the address of a link whose text differs', () => {
  assert.equal(descriptionText('<a href="https://example.com/doc">the doc</a>'), 'the doc (https://example.com/doc)');
});

test('turns paragraphs and list items into lines', () => {
  assert.equal(descriptionText('<p>One</p><ul><li>Two</li><li>Three</li></ul>'), 'One\n- Two\n- Three');
});

test('leaves trailing punctuation out of a link', () => {
  const parts = descriptionParts('Notes: https://example.com/notes.');
  assert.equal(parts[1].href, 'https://example.com/notes');
  assert.equal(parts[2].text, '.');
});

test('makes links only of web addresses', () => {
  assert.equal(descriptionParts('javascript:alert(1)').some((part) => part.href), false);
});
