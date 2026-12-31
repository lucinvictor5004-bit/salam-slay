/**
 * Centralized timing and motion configuration for the SALAM 3D Ceremony Runway (/admin/show).
 * Adjust any duration, speed, or camera pacing here without touching scene logic.
 */
export const CEREMONY_TIMINGS = {
  /** Seconds each spotlight lingers on a nominee during DRUMROLL scan */
  drumrollHoldPerNomineeSec: 0.72,
  /** Reveal flash decay duration (seconds) */
  revealFlashDurationSec: 0.85,
  /** Total duration of the winner walking from back of stage to pedestal (seconds) */
  walkDurationSec: 6.2,
  /** Number of footsteps across the runway walk (syncs bob & tilt to distance so feet never slide) */
  walkStepCount: 12,
  /** Camera dolly smoothing factor per second */
  cameraLerpSpeed: 3.2,
  /** Spotlight target tracking smoothing factor per second */
  spotlightLerpSpeed: 6.0,
  /** Pedestal step-up transition duration (seconds) */
  pedestalStepUpSec: 0.65,
  /** Confetti / golden particles count on pedestal celebration */
  confettiCount: 240,
  /** Atmospheric haze particles count */
  hazeParticleCount: 90,
} as const;
