import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { clearState, loadState, saveState } from '../lib/storage';
import { initQuizState } from '../lib/quiz-engine';

const store = new Map<string, string>();
const g = globalThis as Record<string, unknown>;
g.window = globalThis;
g.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

beforeEach(() => store.clear());

test('saved progress round-trips and the current question is cleared', () => {
  const state = { ...initQuizState(), score: 42, totalAsked: 5 };
  saveState(state);
  const loaded = loadState();
  assert.equal(loaded.score, 42);
  assert.equal(loaded.totalAsked, 5);
  assert.deepEqual(loaded.roundQueue, state.roundQueue);
  assert.equal(loaded.currentQuestion, null);
});

for (const raw of ['null', '{}', '[]', '"x"', '{"score":1}', 'not json']) {
  test(`malformed saved state ${raw} falls back to a fresh state`, () => {
    store.set('capital-quizeroo-state', raw);
    const loaded = loadState();
    assert.equal(loaded.score, 0);
    assert.equal(loaded.roundNumber, 1);
    assert.ok(loaded.roundQueue.length > 0);
  });
}

test('clearState does not throw when storage access is denied', () => {
  const original = g.localStorage;
  g.localStorage = {
    removeItem: () => {
      throw new Error('SecurityError');
    },
  };
  try {
    assert.doesNotThrow(() => clearState());
  } finally {
    g.localStorage = original;
  }
});
