import { Plugin, ReactGrabAPI } from 'react-grab';

/**
 * Rails plugin for react-grab.
 *
 * Detects Rails 8 constructs (Stimulus controllers, Turbo Frames, ERB partials,
 * ViewComponents) and enriches the overlay label, copied snippet, and agent context
 * with Rails-specific information.
 */
declare const railsPlugin: Plugin;

interface StimulusInfo {
    controllers: string[];
    filePaths: string[];
    targets: string[];
    actions: string[];
    values: string[];
}
/**
 * Detect Stimulus controller information from a DOM element.
 * Walks up the tree to find the nearest data-controller, then extracts
 * controller names, file paths, targets, actions, and values.
 */
declare const detectStimulus: (element: Element) => StimulusInfo | null;

interface TurboFrameInfo {
    id: string;
    src?: string;
}
/**
 * Detect if an element is within a Turbo Frame and extract its id/src.
 */
declare const detectTurboFrame: (element: Element) => TurboFrameInfo | null;

interface RailsPartialInfo {
    filePath: string;
    type: "partial" | "template";
}
/**
 * Detect Rails partial/template annotations around a DOM element.
 * Requires `config.action_view.annotate_rendered_view_with_filenames = true` in Rails.
 */
declare const detectRailsPartial: (element: Element) => RailsPartialInfo | null;

interface ViewComponentInfo {
    componentName: string;
    filePath: string;
}
/**
 * Detect ViewComponent from DOM element using either:
 * 1. Rails view annotation comments referencing app/components/
 * 2. data-component attributes
 */
declare const detectViewComponent: (element: Element) => ViewComponentInfo | null;

interface RailsContext {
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
 * Aggregate all Rails detectors and produce a unified context.
 * Returns null if no Rails constructs are detected.
 */
declare const getRailsContext: (element: Element) => RailsContext | null;

declare global {
    interface Window {
        __REACT_GRAB__?: ReactGrabAPI;
    }
    interface WindowEventMap {
        "react-grab:init": CustomEvent<ReactGrabAPI>;
    }
}

export { type RailsContext, type RailsPartialInfo, type StimulusInfo, type TurboFrameInfo, type ViewComponentInfo, detectRailsPartial, detectStimulus, detectTurboFrame, detectViewComponent, getRailsContext, railsPlugin };
