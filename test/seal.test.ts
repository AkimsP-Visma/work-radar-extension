import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSealKey, seal, unseal } from '../src/shared/seal.ts';

const TOKEN = 'ghp_abcdefghijklmnopqrstuvwxyz0123456789';

test('a sealed value opens back to the original text', async () => {
  const key = await generateSealKey();

  assert.equal(await unseal(key, await seal(key, TOKEN)), TOKEN);
});

test('the sealed form carries neither the text nor its pattern', async () => {
  const key = await generateSealKey();

  const sealed = await seal(key, TOKEN);

  assert.doesNotMatch(JSON.stringify(sealed), /ghp_|abcdefghij/);
});

test('sealing the same text twice gives different results', async () => {
  const key = await generateSealKey();

  const first = await seal(key, TOKEN);
  const second = await seal(key, TOKEN);

  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
});

test('generates a different key every time', async () => {
  assert.notEqual((await generateSealKey()).k, (await generateSealKey()).k);
});

test('a value cannot be opened with another key', async () => {
  const sealed = await seal(await generateSealKey(), TOKEN);

  await assert.rejects(unseal(await generateSealKey(), sealed));
});

test('a value that was altered cannot be opened', async () => {
  const key = await generateSealKey();
  const sealed = await seal(key, TOKEN);
  const flipped = sealed.ciphertext.startsWith('A') ? 'B' : 'A';

  await assert.rejects(unseal(key, { ...sealed, ciphertext: flipped + sealed.ciphertext.slice(1) }));
});
