export interface RailsPartialInfo {
  filePath: string;
  type: "partial" | "template";
}

/**
 * Pattern to match Rails view annotation comments:
 *   <!-- BEGIN app/views/users/_user.html.erb -->
 *   <!-- BEGIN app/views/layouts/application.html.erb -->
 */
const BEGIN_COMMENT_PATTERN =
  /^\s*BEGIN\s+(.+?\.(html\.erb|html\.haml|html\.slim|erb|haml|slim))\s*$/;

/**
 * Check if a node is a comment node and extract a BEGIN file path from it.
 */
const parseBeginComment = (node: Node): string | null => {
  if (node.nodeType !== Node.COMMENT_NODE) return null;

  const text = node.textContent?.trim();
  if (!text) return null;

  const match = text.match(BEGIN_COMMENT_PATTERN);
  return match ? match[1] : null;
};

/**
 * Walk backward through previous siblings, then up to parent,
 * looking for the nearest Rails BEGIN comment annotation.
 *
 * Rails adds these comments when `config.action_view.annotate_rendered_view_with_filenames = true`.
 */
const findNearestBeginComment = (element: Element): string | null => {
  let current: Node | null = element;

  while (current) {
    // Check previous siblings (walk backward)
    let sibling: Node | null = current.previousSibling;
    while (sibling) {
      const filePath = parseBeginComment(sibling);
      if (filePath) return filePath;

      // Skip whitespace text nodes
      if (
        sibling.nodeType === Node.TEXT_NODE &&
        sibling.textContent?.trim() === ""
      ) {
        sibling = sibling.previousSibling;
        continue;
      }

      // If we hit a non-comment, non-whitespace node, stop searching siblings
      if (sibling.nodeType !== Node.COMMENT_NODE) break;

      sibling = sibling.previousSibling;
    }

    // Move up to parent and continue
    current = current.parentNode;
    if (current === document.documentElement || current === document) break;
  }

  return null;
};

/**
 * Determine if a file path is a partial or a template.
 * Partials start with an underscore in the filename.
 */
const classifyViewFile = (filePath: string): "partial" | "template" => {
  const fileName = filePath.split("/").pop() ?? "";
  return fileName.startsWith("_") ? "partial" : "template";
};

/**
 * Detect Rails partial/template annotations around a DOM element.
 * Requires `config.action_view.annotate_rendered_view_with_filenames = true` in Rails.
 */
export const detectRailsPartial = (
  element: Element,
): RailsPartialInfo | null => {
  const filePath = findNearestBeginComment(element);
  if (!filePath) return null;

  return {
    filePath,
    type: classifyViewFile(filePath),
  };
};
