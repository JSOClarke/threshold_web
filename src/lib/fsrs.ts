export type FsrsRating = 1 | 2 | 3 | 4;

export interface FsrsState {
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  intervalDays: number;
  lastReviewedAt?: string | null;
}

export interface FsrsScheduleResult extends FsrsState {
  dueAt: string;
  intervalLabel: string;
}

export interface FsrsButtonPreview {
  rating: FsrsRating;
  label: "Again" | "Hard" | "Good" | "Easy";
  intervalLabel: string;
  keyHint: string;
}

// Standard FSRS-4.5 default weights (17 parameters)
const W = [
  0.4, 1.2, 3.1, 7.9, 4.93, 0.94, 0.86, 0.01,
  1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61,
];

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function formatIntervalLabel(intervalDays: number): string {
  if (intervalDays <= 0) return "10m";
  if (intervalDays < 14) return `${intervalDays}d`;
  if (intervalDays < 60) return `${Math.round(intervalDays / 7)}w`;
  if (intervalDays < 365) return `${Math.round(intervalDays / 30)}mo`;
  return `${(intervalDays / 365).toFixed(1).replace(/\.0$/, "")}y`;
}

export function defaultFsrsState(intervalDays = 0, reps = 0): FsrsState {
  return {
    stability: intervalDays > 0 ? intervalDays : 0,
    difficulty: 5.0,
    reps,
    lapses: 0,
    intervalDays,
    lastReviewedAt: null,
  };
}

export function scheduleFsrs(
  state: FsrsState,
  rating: FsrsRating,
  now = new Date()
): FsrsScheduleResult {
  const isFirst = state.reps <= 0 || state.stability <= 0;
  const d0Good = clamp(W[4], 1, 10);

  let nextS: number;
  let nextD: number;
  let nextInterval: number;
  let nextLapses = state.lapses;

  if (isFirst) {
    nextS = W[rating - 1];
    nextD = clamp(W[4] - (rating - 3) * W[5], 1, 10);
    if (rating === 1) {
      nextInterval = 0;
      nextLapses += 1;
    } else {
      nextInterval = Math.max(1, Math.round(nextS));
    }
  } else {
    const prevMs = state.lastReviewedAt ? new Date(state.lastReviewedAt).getTime() : now.getTime();
    const elapsedDays = Math.max(0, (now.getTime() - prevMs) / 86_400_000) || Math.max(1, state.intervalDays);
    const retrievability = Math.pow(1 + elapsedDays / (9 * state.stability), -1);

    nextD = clamp(W[7] * d0Good + (1 - W[7]) * (state.difficulty - W[6] * (rating - 3)), 1, 10);

    if (rating === 1) {
      nextS = Math.max(
        0.2,
        W[11] * Math.pow(nextD, -W[12]) * (Math.pow(state.stability + 1, W[13]) - 1) * Math.exp(W[14] * (1 - retrievability))
      );
      nextInterval = 0;
      nextLapses += 1;
    } else {
      const mod = rating === 2 ? W[15] : rating === 4 ? W[16] : 1;
      const gain =
        Math.exp(W[8]) *
        (11 - nextD) *
        Math.pow(state.stability, -W[9]) *
        (Math.exp(W[10] * (1 - retrievability)) - 1) *
        mod;
      nextS = Math.max(state.stability + 0.1, state.stability * (1 + gain));
      const baseDays = Math.round(nextS);
      if (rating === 2) nextInterval = clamp(Math.max(1, baseDays), 1, 365);
      else if (rating === 3) nextInterval = clamp(Math.max(state.intervalDays + 1, baseDays), 1, 365);
      else nextInterval = clamp(Math.max(state.intervalDays + 2, baseDays), 2, 365);
    }
  }

  const due = new Date(now.getTime());
  if (nextInterval <= 0) due.setMinutes(due.getMinutes() + 10);
  else due.setDate(due.getDate() + nextInterval);

  return {
    stability: Number(nextS.toFixed(2)),
    difficulty: Number(nextD.toFixed(2)),
    reps: state.reps + 1,
    lapses: nextLapses,
    intervalDays: nextInterval,
    lastReviewedAt: now.toISOString(),
    dueAt: due.toISOString(),
    intervalLabel: formatIntervalLabel(nextInterval),
  };
}

export function previewFsrsButtons(state: FsrsState, now = new Date()): FsrsButtonPreview[] {
  const labels: Array<[FsrsRating, "Again" | "Hard" | "Good" | "Easy"]> = [
    [1, "Again"],
    [2, "Hard"],
    [3, "Good"],
    [4, "Easy"],
  ];
  return labels.map(([rating, label]) => ({
    rating,
    label,
    intervalLabel: scheduleFsrs(state, rating, now).intervalLabel,
    keyHint: String(rating),
  }));
}
