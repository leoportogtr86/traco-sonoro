import test from 'node:test';
import assert from 'node:assert/strict';
import { createEditor } from '../src/editor.mjs';

test('só uma entrada assume o traço, que é descartado ao terminar', () => {
  const editor = createEditor();
  const start = { x: 0, y: 1 };
  const end = { x: 1, y: 0 };
  assert.equal(editor.begin(start, 'pointer', 7), true);
  assert.equal(editor.begin(end, 'hand'), false);
  assert.equal(editor.matches('pointer', 7), true);
  assert.equal(editor.matches('pointer', 8), false);
  assert.equal(editor.extend({ x: 0.001, y: 1 }), false);
  assert.equal(editor.extend(end), true);
  assert.deepEqual(editor.finish(), [start, end]);
  assert.deepEqual(editor.draft, []);
  assert.equal(editor.contact, null);
  assert.equal(editor.finish(), null);
  assert.equal(editor.begin(end, 'hand'), true);
  assert.deepEqual(editor.draft, [end]);
  editor.finish();
  assert.deepEqual(editor.draft, []);
  assert.equal(editor.matches('hand'), false);
});
