import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_DATA } from '../lib/data';
import {
  buildQuestion,
  calculatePoints,
  getNextQuestion,
  initQuizState,
  submitAnswer,
} from '../lib/quiz-engine';

test('streak bonus is +5 at 2, +10 at 3, +15 at 5', () => {
  const bonuses = [1, 2, 3, 4, 5, 6].map(s => calculatePoints(s).streakBonus);
  assert.deepEqual(bonuses, [0, 5, 10, 10, 15, 15]);
});

test('scoring uses the streak after the answer', () => {
  let state = initQuizState();
  const earned: number[] = [];
  for (let i = 0; i < 5; i++) {
    state = getNextQuestion(state).state;
    const res = submitAnswer(state, state.currentQuestion!.correctAnswer);
    earned.push(res.feedback.points);
    state = res.state;
  }
  assert.deepEqual(earned, [10, 15, 20, 20, 25]);
  assert.equal(state.streak, 5);
});

test('a wrong answer resets the streak and scores nothing', () => {
  let state = getNextQuestion(initQuizState()).state;
  state = submitAnswer(state, state.currentQuestion!.correctAnswer).state;
  state = getNextQuestion(state).state;
  const res = submitAnswer(state, '__wrong__');
  assert.equal(res.feedback.points, 0);
  assert.equal(res.state.streak, 0);
  assert.equal(res.state.bestStreak, 1);
});

test('an unanswered place stays at the head of the queue', () => {
  const first = getNextQuestion(initQuizState()).state;
  const again = getNextQuestion(first).state;
  assert.equal(again.currentQuestion!.place.id, first.currentQuestion!.place.id);
  assert.equal(again.roundQueue.length, ALL_DATA.length);
});

test('a round asks every place once, then starts round 2', () => {
  let state = initQuizState();
  const seen = new Set<string>();
  for (let i = 0; i < ALL_DATA.length; i++) {
    state = getNextQuestion(state).state;
    seen.add(state.currentQuestion!.place.id);
    state = submitAnswer(state, state.currentQuestion!.correctAnswer).state;
  }
  assert.equal(seen.size, ALL_DATA.length);
  state = getNextQuestion(state).state;
  assert.equal(state.roundNumber, 2);
  assert.equal(state.answeredInRound, 0);
});

test('unknown ids in a saved queue are dropped', () => {
  const state = { ...initQuizState(), roundQueue: ['nope', ALL_DATA[0].id] };
  const next = getNextQuestion(state).state;
  assert.deepEqual(next.roundQueue, [ALL_DATA[0].id]);
});

test('options are unique and only one is correct, including shared capitals', () => {
  for (let run = 0; run < 50; run++) {
    for (const place of ALL_DATA) {
      for (const type of ['name_the_capital', 'name_the_place'] as const) {
        const q = buildQuestion(place, type);
        assert.equal(new Set(q.options).size, q.options.length, `${place.id} ${type}`);
        assert.ok(q.options.includes(q.correctAnswer));
        if (type === 'name_the_place') {
          const right = q.options.filter(o =>
            ALL_DATA.some(p => p.name === o && p.capital === place.capital)
          );
          assert.equal(right.length, 1, `${place.id} has ${right.join(', ')}`);
        }
      }
    }
  }
});

test('classification questions have the right answer among two options', () => {
  for (const place of ALL_DATA) {
    const type = place.type === 'state' || place.type === 'union_territory' ? 'state_or_ut' : 'north_or_south';
    const q = buildQuestion(place, type);
    assert.equal(q.options.length, 2);
    assert.ok(q.options.includes(q.correctAnswer));
  }
});
