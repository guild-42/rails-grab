import { detectStimulus, type StimulusInfo } from "./detectors/stimulus.js";
import {
  detectTurboFrame,
  type TurboFrameInfo,
} from "./detectors/turbo-frame.js";
import {
  detectRailsPartial,
  type RailsPartialInfo,
} from "./detectors/rails-partial.js";
import {
  detectViewComponent,
  type ViewComponentInfo,
} from "./detectors/view-component.js";
import {
  filePathToDisplayName,
  partialPathToDisplayName,
} from "./utils/rails-file-path.js";

export interface RailsContext {
  /** Display name shown in the element label */
  displayName: string;
  /** Primary file path for "open in editor" */
  primaryFilePath: string;
  /** Formatted context string appended to the snippet */
  stackContext: string;
  /** Raw detection results */
  stimulus: StimulusInfo | null;
  turboFrame: TurboFrameInfo | null;
  partial: RailsPartialInfo | null;
  viewComponent: ViewComponentInfo | null;
}

/**
 * Format the stack context lines from all detectors.
 *
 * Priority ordering for display name and primary file path:
 *   1. Partial path (most specific — tells you exactly which file rendered this)
 *   2. Stimulus controller (tells you the JS behavior attached)
 *   3. ViewComponent (component class name)
 *   4. Turbo Frame (frame ID)
 */
const formatStackContext = (
  stimulus: StimulusInfo | null,
  turboFrame: TurboFrameInfo | null,
  partial: RailsPartialInfo | null,
  viewComponent: ViewComponentInfo | null,
): string => {
  const lines: string[] = [];

  if (stimulus) {
    for (let i = 0; i < stimulus.controllers.length; i++) {
      lines.push(
        `\n  in ${stimulus.controllers[i]} (at ${stimulus.filePaths[i]})`,
      );
    }
    if (stimulus.actions.length > 0) {
      lines.push(`\n  actions: ${stimulus.actions.join(", ")}`);
    }
    if (stimulus.targets.length > 0) {
      lines.push(`\n  targets: ${stimulus.targets.join(", ")}`);
    }
  }

  if (partial) {
    const label = partial.type === "partial" ? "partial" : "template";
    lines.push(`\n  in ${label} (at ${partial.filePath})`);
  }

  if (viewComponent) {
    lines.push(
      `\n  in ${viewComponent.componentName} (at ${viewComponent.filePath})`,
    );
  }

  if (turboFrame) {
    const src = turboFrame.src ? `, src="${turboFrame.src}"` : "";
    lines.push(`\n  in turbo-frame#${turboFrame.id}${src}`);
  }

  return lines.join("");
};

/**
 * Determine the display name based on detection priority.
 */
const resolveDisplayName = (
  stimulus: StimulusInfo | null,
  turboFrame: TurboFrameInfo | null,
  partial: RailsPartialInfo | null,
  viewComponent: ViewComponentInfo | null,
): string | null => {
  if (partial) {
    return partialPathToDisplayName(partial.filePath);
  }
  if (stimulus && stimulus.controllers.length > 0) {
    return filePathToDisplayName(stimulus.filePaths[0]);
  }
  if (viewComponent) {
    return viewComponent.componentName;
  }
  if (turboFrame) {
    return `turbo-frame#${turboFrame.id}`;
  }
  return null;
};

/**
 * Determine the primary file path based on detection priority.
 */
const resolvePrimaryFilePath = (
  stimulus: StimulusInfo | null,
  partial: RailsPartialInfo | null,
  viewComponent: ViewComponentInfo | null,
): string | null => {
  if (partial) return partial.filePath;
  if (stimulus && stimulus.filePaths.length > 0) return stimulus.filePaths[0];
  if (viewComponent) return viewComponent.filePath;
  return null;
};

/**
 * Aggregate all Rails detectors and produce a unified context.
 * Returns null if no Rails constructs are detected.
 */
export const getRailsContext = (element: Element): RailsContext | null => {
  const stimulus = detectStimulus(element);
  const turboFrame = detectTurboFrame(element);
  const partial = detectRailsPartial(element);
  const viewComponent = detectViewComponent(element);

  // If nothing was detected, return null
  if (!stimulus && !turboFrame && !partial && !viewComponent) {
    return null;
  }

  const displayName =
    resolveDisplayName(stimulus, turboFrame, partial, viewComponent) ??
    "unknown";
  const primaryFilePath =
    resolvePrimaryFilePath(stimulus, partial, viewComponent) ?? "";
  const stackContext = formatStackContext(
    stimulus,
    turboFrame,
    partial,
    viewComponent,
  );

  return {
    displayName,
    primaryFilePath,
    stackContext,
    stimulus,
    turboFrame,
    partial,
    viewComponent,
  };
};
