import { QuizState, initQuizState } from './quiz-engine';

const STORAGE_KEY = 'capital-quizeroo-state';

const NUMERIC_KEYS = [
  'score',
  'totalAsked',
  'correctCount',
  'streak',
  'bestStreak',
  'roundNumber',
  'answeredInRound',
] as const;

// Saved state comes from localStorage, so it may be from an older schema or hand-edited.
function isSavedQuizState(value: unknown): value is QuizState {
  if (typeof value !== 'object' || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    NUMERIC_KEYS.every(k => typeof s[k] === 'number' && Number.isFinite(s[k])) &&
    Array.isArray(s.roundQueue) &&
    s.roundQueue.every(id => typeof id === 'string')
  );
}

export function loadState(): QuizState {
  if (typeof window === 'undefined') return initQuizState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initQuizState();
    const parsed: unknown = JSON.parse(raw);
    if (!isSavedQuizState(parsed)) return initQuizState();
    // Clear current question so a fresh one is generated on load. An unanswered
    // place is still at the head of roundQueue, so it gets asked again.
    return { ...parsed, currentQuestion: null, lastFeedback: null };
  } catch {
    return initQuizState();
  }
}

export function saveState(state: QuizState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage not available
  }
}

export function clearState(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage not available; the in-memory reset still goes ahead
  }
}
