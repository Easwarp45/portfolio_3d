import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// CLOSED-LOOP CATMULL-ROM ROAD SPLINE
//
// A compact circuit that fits cleanly within ~±90 units of origin.
// Mountains are placed >80 units from any control point.
//
// Milestones:
//   t ≈ 0.00  Start     (0,   0,   0)   heading -Z
//   t ≈ 0.25  Skills    (30,  1.5, -60) sweeping right curve
//   t ≈ 0.50  Projects  (60,  2.5, -120) → U-turn → (20, 2.0, -160)
//   t ≈ 0.75  Experience (-30, 1.5, -100) counter-curve back south
//   t ≈ 1.00  Contact   (-20, 0.5, -30)  sweeps back to (0, 0, 0)
// ─────────────────────────────────────────────────────────────────────────────
export const splinePoints: THREE.Vector3[] = [
  // ── 0% – Start grid (origin, heading –Z) ─────────────────────────────────
  new THREE.Vector3(  0,   0.0,    0),

  // ── Lead-in curve (heading –Z, drifting right) ───────────────────────────
  new THREE.Vector3(  8,   0.5,  -18),
  new THREE.Vector3( 18,   1.0,  -38),

  // ── 25% – Skills Highway sweeping right curve ─────────────────────────────
  new THREE.Vector3( 30,   1.5,  -60),   // ≈ t 0.25
  new THREE.Vector3( 42,   2.0,  -80),
  new THREE.Vector3( 52,   2.3, -100),

  // ── 50% – Projects – long straight into U-turn ────────────────────────────
  new THREE.Vector3( 60,   2.5, -120),   // ≈ t 0.50 straight approach
  new THREE.Vector3( 64,   2.4, -138),   // U-turn entry
  new THREE.Vector3( 62,   2.2, -152),   // U-turn apex
  new THREE.Vector3( 50,   2.1, -162),   // curving back
  new THREE.Vector3( 32,   2.0, -168),   // exiting U-turn heading roughly +X/+Z

  // ── Bridge from U-turn toward experience ridge ────────────────────────────
  new THREE.Vector3( 10,   1.8, -162),
  new THREE.Vector3(-10,   1.6, -148),

  // ── 75% – Experience Ridge – counter-curve winding south ─────────────────
  new THREE.Vector3(-30,   1.5, -100),   // ≈ t 0.75 counter-curve
  new THREE.Vector3(-40,   1.2,  -72),
  new THREE.Vector3(-38,   0.9,  -52),

  // ── 100% / Loop – Contact sweep back to origin ────────────────────────────
  new THREE.Vector3(-28,   0.6,  -32),   // ≈ t 0.88
  new THREE.Vector3(-20,   0.5,  -16),   // ≈ t 0.94
  new THREE.Vector3(-10,   0.2,   -5),   // final approach
  // closed=true → connects back to index 0 = (0, 0, 0)
];

/**
 * Closed Catmull-Rom curve — t=1.0 === t=0.0, smooth tangent at seam.
 */
export const roadCurve = new THREE.CatmullRomCurve3(
  splinePoints,
  true,           // closed
  'centripetal',  // avoids self-intersection on tight turns
  0.5,
);

// ─────────────────────────────────────────────────────────────────────────────
// UTILITY FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

/** Safe modular fraction — handles t > 1 or slightly negative values. */
function safeFrac(t: number): number {
  return ((t % 1) + 1) % 1;
}

/**
 * 3D position on the road at normalised progress t ∈ [0, 1].
 * The closed loop means getRoadPoint(1.0) === getRoadPoint(0.0).
 */
export function getRoadPoint(t: number): THREE.Vector3 {
  return roadCurve.getPointAt(safeFrac(t) || 1e-6);
}

/** Unit tangent vector at progress t. */
export function getRoadTangent(t: number): THREE.Vector3 {
  return roadCurve.getTangentAt(safeFrac(t) || 1e-6).normalize();
}

/**
 * A point sideOffset units perpendicular to road at t.
 * Positive = right-hand side of travel direction.
 */
export function getRoadSidePoint(
  t: number,
  sideOffset: number,
  upVector = new THREE.Vector3(0, 1, 0),
): THREE.Vector3 {
  const pos    = getRoadPoint(t);
  const tan    = getRoadTangent(t);
  const normal = new THREE.Vector3().crossVectors(tan, upVector).normalize();
  return pos.clone().addScaledVector(normal, sideOffset);
}
