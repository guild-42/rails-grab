import type { ReactGrabAPI } from "react-grab";
import { railsPlugin } from "./rails-plugin.js";

export { railsPlugin } from "./rails-plugin.js";
export { getRailsContext } from "./rails-context.js";
export { detectStimulus } from "./detectors/stimulus.js";
export { detectTurboFrame } from "./detectors/turbo-frame.js";
export { detectRailsPartial } from "./detectors/rails-partial.js";
export { detectViewComponent } from "./detectors/view-component.js";
export type { RailsContext } from "./rails-context.js";
export type { StimulusInfo } from "./detectors/stimulus.js";
export type { TurboFrameInfo } from "./detectors/turbo-frame.js";
export type { RailsPartialInfo } from "./detectors/rails-partial.js";
export type { ViewComponentInfo } from "./detectors/view-component.js";

declare global {
  interface Window {
    __REACT_GRAB__?: ReactGrabAPI;
  }
  interface WindowEventMap {
    "react-grab:init": CustomEvent<ReactGrabAPI>;
  }
}

/**
 * Auto-register the Rails plugin when react-grab is available.
 *
 * Supports two loading orders:
 *   1. react-grab loads first → __REACT_GRAB__ exists, register immediately
 *   2. rails-grab loads first → listen for the "react-grab:init" event
 */
if (typeof window !== "undefined") {
  const register = (api: ReactGrabAPI) => {
    api.registerPlugin(railsPlugin);
  };

  // If react-grab is already initialized
  if (window.__REACT_GRAB__) {
    register(window.__REACT_GRAB__);
  }

  // Listen for future initialization
  window.addEventListener("react-grab:init", (event) => {
    register(event.detail);
  });
}
