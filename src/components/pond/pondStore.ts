import type {
  PondCustomization,
  PondMood,
  PondStateSnapshot,
  PondWaterTheme,
  RectBox,
} from "@/types/pond";
import type { DomainId, SimulationId } from "@/types/portfolio";

type Listener = () => void;

interface PondSamplers {
  sampleLight: (x: number, y: number) => number;
  sampleKoiTint: (
    x: number,
    y: number,
    out: [number, number, number, number]
  ) => boolean;
}

let headingBox: RectBox | null = null;
let activeSamplers: PondSamplers | null = null;

type PondCommand =
  | { type: "feed"; x: number; y: number }
  | { type: "ripple"; x: number; y: number; strength: number; accent: "emerald" | "water" }
  | { type: "attract"; x: number; y: number; projectId?: SimulationId }
  | { type: "current"; vx: number; vy: number }
  | { type: "happy"; projectId: SimulationId }
  | { type: "addKoi" }
  | { type: "removeKoi" }
  | { type: "randomize" }
  | { type: "randomizeFishSizes" }
  | { type: "randomizeFishSpeeds" }
  | { type: "resetKoi" };

const DEFAULT_CUSTOMIZATION: PondCustomization = {
  speedScale: 1,
  sizeScale: 1,
  speedMix: true,
  sizeMix: true,
  patternChoice: "mix",
  turnChoice: "mix",
  timeOfDay: "auto",
};

type CommandListener = (cmd: PondCommand) => void;

let state: PondStateSnapshot = {
  mood: "intro",
  activeDomain: "backend",
  activeProject: "dotup",
  openProject: null,
  calmnessBoost: 0,
  paused: false,
  waterTheme: 1,
  koiCount: 5,
  hasFed: false,
  displayMode: false,
  customization: { ...DEFAULT_CUSTOMIZATION },
  exploredProjects: [],
};

const listeners = new Set<Listener>();
const commandListeners = new Set<CommandListener>();

function emitState() {
  listeners.forEach((l) => l());
}

function emitCommand(cmd: PondCommand) {
  commandListeners.forEach((l) => l(cmd));
}

export const pondStore = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getSnapshot(): PondStateSnapshot {
    return state;
  },

  subscribeCommands(listener: CommandListener): () => void {
    commandListeners.add(listener);
    return () => commandListeners.delete(listener);
  },

  setMood(mood: PondMood) {
    if (state.mood === mood) return;
    state = {
      ...state,
      mood,
      openProject: mood === "projects" ? state.openProject : null,
    };
    emitState();
  },

  setActiveDomain(activeDomain: DomainId) {
    if (state.activeDomain === activeDomain) return;
    state = { ...state, activeDomain };
    emitState();
  },

  setActiveProject(activeProject: SimulationId) {
    if (state.activeProject === activeProject) return;
    state = { ...state, activeProject };
    emitState();
  },

  setOpenProject(openProject: SimulationId | null) {
    if (state.openProject === openProject) return;
    state = {
      ...state,
      openProject,
      activeProject: openProject ?? state.activeProject,
    };
    emitState();
  },

  setCalmnessBoost(calmnessBoost: number) {
    const clamped = Math.max(0, Math.min(1, calmnessBoost));
    if (state.calmnessBoost === clamped) return;
    state = { ...state, calmnessBoost: clamped };
    emitState();
  },

  setKoiCount(koiCount: number) {
    if (state.koiCount === koiCount) return;
    state = { ...state, koiCount };
    emitState();
  },

  togglePause() {
    state = { ...state, paused: !state.paused };
    emitState();
  },

  setWaterTheme(waterTheme: PondWaterTheme) {
    if (state.waterTheme === waterTheme) return;
    state = { ...state, waterTheme };
    emitState();
  },

  setDisplayMode(displayMode: boolean) {
    if (state.displayMode === displayMode) return;
    state = {
      ...state,
      displayMode,
      mood: displayMode ? "intro" : state.mood,
      openProject: displayMode ? null : state.openProject,
    };
    emitState();
  },

  setCustomization(partial: Partial<PondCustomization>) {
    state = {
      ...state,
      customization: { ...state.customization, ...partial },
    };
    emitState();
  },

  addKoi() {
    emitCommand({ type: "addKoi" });
  },

  removeKoi() {
    emitCommand({ type: "removeKoi" });
  },

  randomizeEnvironment() {
    emitCommand({ type: "randomize" });
  },

  toggleSpeedMix() {
    const next = !state.customization.speedMix;
    state = {
      ...state,
      customization: { ...state.customization, speedMix: next },
    };
    emitState();
    if (next) emitCommand({ type: "randomizeFishSpeeds" });
  },

  toggleSizeMix() {
    const next = !state.customization.sizeMix;
    state = {
      ...state,
      customization: { ...state.customization, sizeMix: next },
    };
    emitState();
    if (next) emitCommand({ type: "randomizeFishSizes" });
  },

  resetCustomization() {
    state = {
      ...state,
      paused: false,
      customization: { ...DEFAULT_CUSTOMIZATION },
    };
    emitState();
    emitCommand({ type: "resetKoi" });
  },

  feed(x: number, y: number) {
    if (!state.hasFed) {
      state = { ...state, hasFed: true };
      emitState();
    }
    emitCommand({ type: "feed", x, y });
  },

  ripple(
    x: number,
    y: number,
    strength = 0.7,
    accent: "emerald" | "water" = "water"
  ) {
    emitCommand({ type: "ripple", x, y, strength, accent });
  },

  attractTo(x: number, y: number, projectId?: SimulationId) {
    emitCommand({ type: "attract", x, y, projectId });
  },

  applyCurrent(vx: number, vy: number) {
    emitCommand({ type: "current", vx, vy });
  },

  celebrateProject(projectId: SimulationId) {
    if (!state.exploredProjects.includes(projectId)) {
      state = {
        ...state,
        exploredProjects: [...state.exploredProjects, projectId],
      };
      emitState();
    }
    emitCommand({ type: "happy", projectId });
  },

  setHeadingBox(box: RectBox | null) {
    headingBox = box;
  },

  getHeadingBox(): RectBox | null {
    return headingBox;
  },

  registerSamplers(samplers: PondSamplers | null) {
    activeSamplers = samplers;
  },

  samplePondLight(x: number, y: number): number {
    return activeSamplers ? activeSamplers.sampleLight(x, y) : 0;
  },

  sampleKoiTint(
    x: number,
    y: number,
    out: [number, number, number, number]
  ): boolean {
    return activeSamplers ? activeSamplers.sampleKoiTint(x, y, out) : false;
  },
};
