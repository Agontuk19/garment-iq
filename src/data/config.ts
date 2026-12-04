// DemoConfig constants. Sources: [E] = established decision, [A]/[P2C] = documented working basis.

export const DEMO_CONFIG = {
  LOW_CONFIDENCE: 0.6, // [E·D4]
  DUP_IOU: 0.5, // [E·D5]
  TAP_SQUARE_W: 0.08, // [E·D7]
  SPOT_TOLERANCE: 0.03, // [E·D7]
  SIZE_CAP_MULT: 4, // [E·D7]
  PASS_MARK: 0.7, // [E·D8]
  ANALYSIS_MS: 2000, // [A #4]
  DRAW_MIN: 0.02, // [A]
  DEFAULT_PERIOD_DAYS: 28, // [A #9]
  RECENT_LIMIT: 10, // [A]
  EVIDENCE_PAGE: 20, // [A]
  PARETO_TOP: 8, // [A]
  REC_MIN_COUNT: 4, // [E·PD-2b]
  REC_MIN_SHARE: 0.6, // [E·PD-2b]
  REC_WINDOW_DAYS: 28, // [E·PD-2b]
  ALERT_MIN_COUNT: 5, // [P2C P-9]
  ALERT_RATIO: 2, // [P2C P-9]
  DAILY_VOLUME_PER_LINE: 5, // [E·PD-4a]
  SEED_FIRST_OFFSET: -55, // [E·PD-4b]
  SEED_LAST_OFFSET: -1, // [E·PD-4b]
  TIME_SLOTS: ['09:00', '10:30', '12:00', '14:30', '16:00'], // [P2C P-8], slots 1..5
} as const;

export type PeriodDays = 7 | 28 | 56;
