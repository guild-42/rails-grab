import { controllerNameToFilePath } from "../utils/rails-file-path.js";

export interface StimulusInfo {
  controllers: string[];
  filePaths: string[];
  targets: string[];
  actions: string[];
  values: string[];
}

/**
 * Walk up from the given element to find the nearest ancestor (or itself)
 * with a `data-controller` attribute.
 */
const findControllerElement = (
  element: Element,
): HTMLElement | null => {
  let current: Element | null = element;
  while (current) {
    if (
      current instanceof HTMLElement &&
      current.hasAttribute("data-controller")
    ) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
};

/**
 * Extract all Stimulus-related attributes from an element and its controller ancestor.
 */
const extractStimulusAttributes = (
  element: Element,
  controllerElement: HTMLElement,
): Pick<StimulusInfo, "targets" | "actions" | "values"> => {
  const controllerNames = controllerElement
    .getAttribute("data-controller")!
    .split(/\s+/)
    .filter(Boolean);

  const targets: string[] = [];
  const actions: string[] = [];
  const values: string[] = [];

  const collectFromElement = (el: Element) => {
    if (!(el instanceof HTMLElement)) return;

    // Collect data-action
    const action = el.getAttribute("data-action");
    if (action) {
      actions.push(action);
    }

    // Collect targets and values from attributes
    for (const attr of el.attributes) {
      const name = attr.name;

      // data-{controller}-target
      for (const controllerName of controllerNames) {
        const targetAttr = `data-${controllerName}-target`;
        if (name === targetAttr) {
          targets.push(`${controllerName}.${attr.value}`);
        }

        // data-{controller}-{name}-value
        const valuePrefix = `data-${controllerName}-`;
        const valueSuffix = "-value";
        if (
          name.startsWith(valuePrefix) &&
          name.endsWith(valueSuffix) &&
          name !== targetAttr
        ) {
          const valueName = name.slice(
            valuePrefix.length,
            -valueSuffix.length,
          );
          values.push(`${controllerName}.${valueName}`);
        }
      }
    }
  };

  // Collect from the selected element itself
  collectFromElement(element);

  // If the selected element is not the controller element, also collect from controller
  if (element !== controllerElement) {
    collectFromElement(controllerElement);
  }

  return { targets, actions, values };
};

/**
 * Detect Stimulus controller information from a DOM element.
 * Walks up the tree to find the nearest data-controller, then extracts
 * controller names, file paths, targets, actions, and values.
 */
export const detectStimulus = (element: Element): StimulusInfo | null => {
  const controllerElement = findControllerElement(element);
  if (!controllerElement) return null;

  const controllerAttr = controllerElement.getAttribute("data-controller");
  if (!controllerAttr) return null;

  const controllers = controllerAttr.split(/\s+/).filter(Boolean);
  if (controllers.length === 0) return null;

  const filePaths = controllers.map(controllerNameToFilePath);
  const { targets, actions, values } = extractStimulusAttributes(
    element,
    controllerElement,
  );

  return { controllers, filePaths, targets, actions, values };
};
