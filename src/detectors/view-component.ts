export interface ViewComponentInfo {
  componentName: string;
  filePath: string;
}

/**
 * Pattern to match ViewComponent annotation comments:
 *   <!-- BEGIN app/components/button_component.html.erb -->
 *   <!-- BEGIN app/components/ui/card_component.html.erb -->
 */
const COMPONENT_COMMENT_PATTERN =
  /^\s*BEGIN\s+(app\/components\/.+?\.(html\.erb|html\.haml|html\.slim|erb|haml|slim))\s*$/;

/**
 * Pattern to detect ViewComponent via data attributes.
 * ViewComponent::Base can set data-component attributes for identification.
 */
const DATA_COMPONENT_ATTR = "data-component";

/**
 * Check previous siblings and parent nodes for ViewComponent BEGIN comments.
 */
const findComponentComment = (element: Element): string | null => {
  let current: Node | null = element;

  while (current) {
    let sibling: Node | null = current.previousSibling;
    while (sibling) {
      if (sibling.nodeType === Node.COMMENT_NODE) {
        const text = sibling.textContent?.trim();
        if (text) {
          const match = text.match(COMPONENT_COMMENT_PATTERN);
          if (match) return match[1];
        }
      }

      // Skip whitespace text nodes
      if (
        sibling.nodeType === Node.TEXT_NODE &&
        sibling.textContent?.trim() === ""
      ) {
        sibling = sibling.previousSibling;
        continue;
      }

      // Stop at non-comment, non-whitespace nodes
      if (sibling.nodeType !== Node.COMMENT_NODE) break;

      sibling = sibling.previousSibling;
    }

    current = current.parentNode;
    if (current === document.documentElement || current === document) break;
  }

  return null;
};

/**
 * Extract component name from a file path.
 *
 * Examples:
 *   "app/components/button_component.html.erb" → "ButtonComponent"
 *   "app/components/ui/card_component.html.erb" → "Ui::CardComponent"
 */
const filePathToComponentName = (filePath: string): string => {
  // Remove "app/components/" prefix and file extension
  const relativePath = filePath
    .replace(/^app\/components\//, "")
    .replace(/\.(html\.)?(erb|haml|slim)$/, "");

  return relativePath
    .split("/")
    .map((segment) =>
      segment
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(""),
    )
    .join("::");
};

/**
 * Check for data-component attribute on element or ancestors.
 */
const findDataComponentElement = (
  element: Element,
): { name: string; el: HTMLElement } | null => {
  let current: Element | null = element;
  while (current) {
    if (
      current instanceof HTMLElement &&
      current.hasAttribute(DATA_COMPONENT_ATTR)
    ) {
      const name = current.getAttribute(DATA_COMPONENT_ATTR);
      if (name) return { name, el: current };
    }
    current = current.parentElement;
  }
  return null;
};

/**
 * Detect ViewComponent from DOM element using either:
 * 1. Rails view annotation comments referencing app/components/
 * 2. data-component attributes
 */
export const detectViewComponent = (
  element: Element,
): ViewComponentInfo | null => {
  // Try comment-based detection first (most reliable)
  const commentPath = findComponentComment(element);
  if (commentPath) {
    return {
      componentName: filePathToComponentName(commentPath),
      filePath: commentPath,
    };
  }

  // Fall back to data-component attribute
  const dataComponent = findDataComponentElement(element);
  if (dataComponent) {
    // Convert component name to file path convention
    const pathSegments = dataComponent.name
      .replace(/::/g, "/")
      .replace(/([A-Z])/g, (match, char, index) =>
        index > 0 &&
        dataComponent.name[index - 1] !== ":" &&
        dataComponent.name[index - 1] !== "/"
          ? `_${char}`
          : char,
      )
      .toLowerCase();

    return {
      componentName: dataComponent.name,
      filePath: `app/components/${pathSegments}.html.erb`,
    };
  }

  return null;
};
