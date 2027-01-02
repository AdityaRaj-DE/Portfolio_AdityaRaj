import type { DomainId, SectionId, SimulationId } from "@/types/portfolio";

export type PondMood = SectionId;

export type PondWaterTheme = 1 | 2 | 3;

export type KoiPattern = "kohaku" | "sanke" | "yamabuki" | "showa";

export type KoiPatternChoice = "mix" | KoiPattern;

export type KoiMotionPhase = "glide" | "turn";

export type KoiTurnStyle = "subtle-arc" | "balanced" | "snappy";

export type KoiTurnChoice = "mix" | KoiTurnStyle;

export type TimeOfDayChoice = "auto" | "dawn" | "day" | "dusk" | "night";

export interface PondLightingState {
  hour: number;
  moonStrength: number;
  shadowDx: number;
  shadowDy: number;
  shadowAlpha: number;
  celestialNx: number;
  celestialNy: number;
  tintRgb: [number, number, number];
  tintStrength: number;
  brightness: number;
  tintKey: string;
  palette: PondWaterPalette;
}

export interface PondCustomization {
  speedScale: number;
  sizeScale: number;
  speedMix: boolean;
  sizeMix: boolean;
  patternChoice: KoiPatternChoice;
  turnChoice: KoiTurnChoice;
  timeOfDay: TimeOfDayChoice;
}

export type PondObstacleKind = "rock" | "bush";

export type PondObstacleVariant =
  | "boulder"
  | "slate"
  | "mossy"
  | "canopy"
  | "fern"
  | "reed"
  | "moss-shrub";

export interface PondObstacle {
  id: string;
  kind: PondObstacleKind;
  variant: PondObstacleVariant;
  nx: number; // normalized viewport x (0..1)
  ny: number; // normalized viewport y (0..1)
  rRatio: number; // radius relative to min(width, height)
  x: number;
  y: number;
  radius: number;
  seed: number;
  swayPhase: number;
}

export interface NumericRange {
  min: number;
  max: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface RectBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface KoiSegment {
  x: number;
  y: number;
  angle: number;
}

export interface KoiEntity {
  id: number;
  tag?: string;
  projectId?: SimulationId;
  pattern: KoiPattern;
  segments: KoiSegment[];
  renderSegments: KoiSegment[];
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  targetSpeed: number;
  depth: number; // 0 = shallow (bright), 1 = deep (dim/teal)
  targetDepth: number;
  baseDepth: number;
  length: number;
  sizeFactor: number;
  speedFactor: number;
  phase: number;
  motionPhase: KoiMotionPhase;
  phaseEndsAt: number;
  cruiseSpeedFactor: number;
  turnRate: number;
  turnStyle: KoiTurnStyle;
  beat: number; // 0..1 coupled swim beat
  kick: number; // 0..1 decaying burst impulse
  flee: number; // 0..1 startle flee intensity
  fleeAngle: number;
  swimEnergy: number; // 0 = calm coast, 1 = active tail burst
  nextKickAt: number;
  kickEndsAt: number;
  turnCurvature: number; // signed rudder bend
  snappyTurnUntil: number;
  leftFinAngle: number;
  rightFinAngle: number;
  tailAngleOffset: number;
  happyUntil: number;
  startleUntil: number;
  blockedTime: number;
}

export interface FoodPellet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  maxAge: number;
  claim: number;
}

export interface Ripple {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  strength: number;
  accent: "emerald" | "water";
  kind: "ring" | "wake" | "sink";
  angle: number;
  seed: number;
}

export interface LilyPad {
  id: string;
  domainId?: DomainId;
  skillId?: string;
  projectId?: SimulationId;
  label?: string;
  homeNx: number;
  homeNy: number;
  baseRadiusRatio: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  radius: number;
  targetRadius: number;
  rotation: number;
  rotSpeed?: number;
  notchAngle: number;
  driftPhase: number;
  seed: number;
  highlighted: boolean;
  presence?: number;
  transitionDelay?: number;
  ripplePending?: boolean;
}

export interface LightPatch {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  alpha: number;
}

export interface WaterBubble {
  x: number;
  y: number;
  radius: number;
  vy: number;
  alpha: number;
  phase: number;
}

export interface WaterSpeck {
  x: number;
  y: number;
  phase: number;
}

export interface PondTarget {
  x: number;
  y: number;
  koiId?: number;
  expiresAt: number;
}

export interface PondCurrent {
  vx: number;
  vy: number;
  expiresAt: number;
}

export interface PondStateSnapshot {
  mood: PondMood;
  activeDomain: DomainId;
  activeProject: SimulationId;
  openProject: SimulationId | null;
  calmnessBoost: number;
  paused: boolean;
  waterTheme: PondWaterTheme;
  koiCount: number;
  hasFed: boolean;
  displayMode: boolean;
  customization: PondCustomization;
  exploredProjects: SimulationId[];
}

export interface PondWaterPalette {
  edge: string;
  center: string;
  deepTint: string;
  dapple: string;
  speck: string;
}

export interface KoiSizeConfig {
  desktopViewportRatio: number;
  desktopLengthRange: NumericRange;
  mobileViewportRatio: number;
  mobileLengthRange: NumericRange;
  individualScaleRange: NumericRange;
  widthRatio: number;
}

export interface KoiMovementConfig {
  baseSpeed: number;
  maxSpeed: number;
  hoverSpeedRange: NumericRange;
  hoverProbability: number;
  glideDurationRange: NumericRange;
  turnDurationRange: NumericRange;
  glideSpeedRange: NumericRange;
  turnSpeedRange: NumericRange;
  glideDriftRateMax: number;
  turnRateRange: NumericRange;
  wanderMaxTurnRate: number;
  seekSpeedMultiplier: number;
  seekMaxTurnRate: number;
  startleSpeedMultiplier: number;
  startleMaxTurnRate: number;
  startleDurationSec: number;
  contactCalmFactor: number;
}

export interface FoliageGenConfig {
  desktopScale: number;
  mobileScale: number;
  cornerBoulderRadiusRange: NumericRange;
  cornerBushRadiusRange: NumericRange;
  flankRadiusRange: NumericRange;
  bankElementRadiusRange: NumericRange;
  desktopSideBankCountRange: NumericRange;
  mobileCapCountRange: NumericRange;
  positionJitter: number;
}

export interface KoiSpatialConfig {
  separationLengthFactor: number;
  separationStrength: number;
  separationDepthThreshold: number;
  crowdRadiusLengthFactor: number;
  maxKoiPerZone: number;
  crowdDeflectStrength: number;
  edgeMarginRatio: number;
  edgeTurnStrength: number;
  panelAvoidPadding: number;
  panelAvoidStrength: number;
  maxAttractedKoi: number;
}

export interface KoiBiomechanicsConfig {
  jointMaxBendRad: number;
  swimWaveAmpRatio: number;
  pelletClaimPenaltyPx: number;
  thrustAccel: number;
  waterDrag: number;
  turnFlickEnergy: number;
  kickIntervalRange: NumericRange;
  kickDurationRange: NumericRange;
  kickEnergyBoost: number;
  swimEnergyDecay: number;
  coastTailAmplitude: number;
  burstTailAmplitude: number;
  snappyTurnThresholdRad: number;
  snappyTurnDurationSec: number;
  snappyTurnRateMultiplier: number;
  pectoralFinLengthRatio: number;
  pelvicFinLengthRatio: number;
}

export interface PondConfig {
  desktopKoiCount: number;
  mobileKoiCount: number;
  mobileBreakpoint: number;
  maxRipples: number;
  maxPellets: number;
  pelletLifetimeSec: number;
  foodSeekRadiusPx: number;
  startleDistancePx: number;
  size: KoiSizeConfig;
  movement: KoiMovementConfig;
  biomechanics: KoiBiomechanicsConfig;
  spatial: KoiSpatialConfig;
  waterThemes: Record<PondWaterTheme, PondWaterPalette>;
}
