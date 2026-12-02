import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCollection } from '../javascript/collection-json.js';

test('accepts the existing collection format and an empty collection', () => {
  const collection = [
    { name: 'Work & Café', items: [{ text: '<draft> — résumé 日本語', checked: false }] }
  ];
  assert.deepEqual(parseCollection(JSON.stringify(collection)), collection);
  assert.deepEqual(parseCollection('[]'), []);
});

test('rejects malformed JSON and invalid collection shapes', () => {
  assert.throws(() => parseCollection('['), /valid JSON/);
  assert.throws(() => parseCollection('{}'), /JSON array/);
  assert.throws(() => parseCollection('[{"name":"Work","items":null}]'), /List 1/);
  assert.throws(
    () => parseCollection('[{"name":"Work","items":[{"text":"Draft","checked":"false"}]}]'),
    /Item 1 in list 1/
  );
});
