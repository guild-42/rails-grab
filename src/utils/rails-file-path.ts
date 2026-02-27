/**
 * Convert a Stimulus controller name (from data-controller) to its conventional file path.
 *
 * Examples:
 *   "dropdown"        → "app/javascript/controllers/dropdown_controller.js"
 *   "users--search"   → "app/javascript/controllers/users/search_controller.js"
 *   "admin--modal"    → "app/javascript/controllers/admin/modal_controller.js"
 *   "hello-world"     → "app/javascript/controllers/hello_world_controller.js"
 */
export const controllerNameToFilePath = (controllerName: string): string => {
  const parts = controllerName.split("--");
  const fileName = parts.pop()!.replace(/-/g, "_");
  const directories = parts.map((part) => part.replace(/-/g, "_"));

  const segments = [...directories, `${fileName}_controller.js`];
  return `app/javascript/controllers/${segments.join("/")}`;
};

/**
 * Extract the display name from a controller file path.
 *
 * Examples:
 *   "app/javascript/controllers/dropdown_controller.js" → "dropdown_controller"
 *   "app/javascript/controllers/users/search_controller.js" → "search_controller"
 */
export const filePathToDisplayName = (filePath: string): string => {
  const fileName = filePath.split("/").pop() ?? filePath;
  return fileName.replace(/\.[^.]+$/, "");
};

/**
 * Extract the display name from a partial file path.
 *
 * Examples:
 *   "app/views/users/_user.html.erb" → "_user.html.erb"
 *   "app/views/shared/_dropdown.html.erb" → "_dropdown.html.erb"
 */
export const partialPathToDisplayName = (filePath: string): string => {
  return filePath.split("/").pop() ?? filePath;
};
