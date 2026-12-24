/**
 * Per-frame data shared between the page and the 3D scene. It is mutated
 * directly, so scrolling and dragging never trigger React renders.
 */
export interface JourneyBridge {
  /** Scroll progress through the section, 0 to 1 */
  progress: number;
  /** Increased when the visitor jumps to a destination */
  jump: number;
  /** Open landmark, or null when the camera is on the path */
  focusId: string | null;
  /** Horizontal and vertical space covered by the open panel, in pixels */
  panelRight: number;
  panelBottom: number;
  /** True when the last press turned into a drag, so it should not count as a click */
  dragged: boolean;
  /** Set to true to ease the view back to centre */
  recentre: boolean;
  /** Called when dragging turns the view away from the path, and when it comes back */
  onTurned: (turned: boolean) => void;
  /** Label elements, positioned by the scene every frame */
  labels: Map<string, HTMLElement>;
}

export function createBridge(): JourneyBridge {
  return {
    progress: 0,
    jump: 0,
    focusId: null,
    panelRight: 0,
    panelBottom: 0,
    dragged: false,
    recentre: false,
    onTurned: () => {},
    labels: new Map(),
  };
}
