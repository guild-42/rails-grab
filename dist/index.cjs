'use strict';

/**
 * rails-grab v0.1.0
 * https://github.com/sangyeolyi/rails-grab
 * MIT License
 */

// src/utils/rails-file-path.ts
var controllerNameToFilePath = (controllerName) => {
  const parts = controllerName.split("--");
  const fileName = parts.pop().replace(/-/g, "_");
  const directories = parts.map((part) => part.replace(/-/g, "_"));
  const segments = [...directories, `${fileName}_controller.js`];
  return `app/javascript/controllers/${segments.join("/")}`;
};
var filePathToDisplayName = (filePath) => {
  const fileName = filePath.split("/").pop() ?? filePath;
  return fileName.replace(/\.[^.]+$/, "");
};
var partialPathToDisplayName = (filePath) => {
  return filePath.split("/").pop() ?? filePath;
};

// src/detectors/stimulus.ts
var findControllerElement = (element) => {
  let current = element;
  while (current) {
    if (current instanceof HTMLElement && current.hasAttribute("data-controller")) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
};
var extractStimulusAttributes = (element, controllerElement) => {
  const controllerNames = controllerElement.getAttribute("data-controller").split(/\s+/).filter(Boolean);
  const targets = [];
  const actions = [];
  const values = [];
  const collectFromElement = (el) => {
    if (!(el instanceof HTMLElement)) return;
    const action = el.getAttribute("data-action");
    if (action) {
      actions.push(action);
    }
    for (const attr of el.attributes) {
      const name = attr.name;
      for (const controllerName of controllerNames) {
        const targetAttr = `data-${controllerName}-target`;
        if (name === targetAttr) {
          targets.push(`${controllerName}.${attr.value}`);
        }
        const valuePrefix = `data-${controllerName}-`;
        const valueSuffix = "-value";
        if (name.startsWith(valuePrefix) && name.endsWith(valueSuffix) && name !== targetAttr) {
          const valueName = name.slice(
            valuePrefix.length,
            -valueSuffix.length
          );
          values.push(`${controllerName}.${valueName}`);
        }
      }
    }
  };
  collectFromElement(element);
  if (element !== controllerElement) {
    collectFromElement(controllerElement);
  }
  return { targets, actions, values };
};
var detectStimulus = (element) => {
  const controllerElement = findControllerElement(element);
  if (!controllerElement) return null;
  const controllerAttr = controllerElement.getAttribute("data-controller");
  if (!controllerAttr) return null;
  const controllers = controllerAttr.split(/\s+/).filter(Boolean);
  if (controllers.length === 0) return null;
  const filePaths = controllers.map(controllerNameToFilePath);
  const { targets, actions, values } = extractStimulusAttributes(
    element,
    controllerElement
  );
  return { controllers, filePaths, targets, actions, values };
};

// src/detectors/turbo-frame.ts
var findTurboFrame = (element) => {
  let current = element;
  while (current) {
    if (current.tagName.toLowerCase() === "turbo-frame") {
      return current;
    }
    current = current.parentElement;
  }
  return null;
};
var detectTurboFrame = (element) => {
  const frame = findTurboFrame(element);
  if (!frame) return null;
  const id = frame.getAttribute("id");
  if (!id) return null;
  const src = frame.getAttribute("src") ?? void 0;
  return { id, src };
};

// src/detectors/rails-partial.ts
var BEGIN_COMMENT_PATTERN = /^\s*BEGIN\s+(.+?\.(html\.erb|html\.haml|html\.slim|erb|haml|slim))\s*$/;
var parseBeginComment = (node) => {
  if (node.nodeType !== Node.COMMENT_NODE) return null;
  const text = node.textContent?.trim();
  if (!text) return null;
  const match = text.match(BEGIN_COMMENT_PATTERN);
  return match ? match[1] : null;
};
var findNearestBeginComment = (element) => {
  let current = element;
  while (current) {
    let sibling = current.previousSibling;
    while (sibling) {
      const filePath = parseBeginComment(sibling);
      if (filePath) return filePath;
      if (sibling.nodeType === Node.TEXT_NODE && sibling.textContent?.trim() === "") {
        sibling = sibling.previousSibling;
        continue;
      }
      if (sibling.nodeType !== Node.COMMENT_NODE) break;
      sibling = sibling.previousSibling;
    }
    current = current.parentNode;
    if (current === document.documentElement || current === document) break;
  }
  return null;
};
var classifyViewFile = (filePath) => {
  const fileName = filePath.split("/").pop() ?? "";
  return fileName.startsWith("_") ? "partial" : "template";
};
var detectRailsPartial = (element) => {
  const filePath = findNearestBeginComment(element);
  if (!filePath) return null;
  return {
    filePath,
    type: classifyViewFile(filePath)
  };
};

// src/detectors/view-component.ts
var COMPONENT_COMMENT_PATTERN = /^\s*BEGIN\s+(app\/components\/.+?\.(html\.erb|html\.haml|html\.slim|erb|haml|slim))\s*$/;
var DATA_COMPONENT_ATTR = "data-component";
var findComponentComment = (element) => {
  let current = element;
  while (current) {
    let sibling = current.previousSibling;
    while (sibling) {
      if (sibling.nodeType === Node.COMMENT_NODE) {
        const text = sibling.textContent?.trim();
        if (text) {
          const match = text.match(COMPONENT_COMMENT_PATTERN);
          if (match) return match[1];
        }
      }
      if (sibling.nodeType === Node.TEXT_NODE && sibling.textContent?.trim() === "") {
        sibling = sibling.previousSibling;
        continue;
      }
      if (sibling.nodeType !== Node.COMMENT_NODE) break;
      sibling = sibling.previousSibling;
    }
    current = current.parentNode;
    if (current === document.documentElement || current === document) break;
  }
  return null;
};
var filePathToComponentName = (filePath) => {
  const relativePath = filePath.replace(/^app\/components\//, "").replace(/\.(html\.)?(erb|haml|slim)$/, "");
  return relativePath.split("/").map(
    (segment) => segment.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join("")
  ).join("::");
};
var findDataComponentElement = (element) => {
  let current = element;
  while (current) {
    if (current instanceof HTMLElement && current.hasAttribute(DATA_COMPONENT_ATTR)) {
      const name = current.getAttribute(DATA_COMPONENT_ATTR);
      if (name) return { name, el: current };
    }
    current = current.parentElement;
  }
  return null;
};
var detectViewComponent = (element) => {
  const commentPath = findComponentComment(element);
  if (commentPath) {
    return {
      componentName: filePathToComponentName(commentPath),
      filePath: commentPath
    };
  }
  const dataComponent = findDataComponentElement(element);
  if (dataComponent) {
    const pathSegments = dataComponent.name.replace(/::/g, "/").replace(
      /([A-Z])/g,
      (match, char, index) => index > 0 && dataComponent.name[index - 1] !== ":" && dataComponent.name[index - 1] !== "/" ? `_${char}` : char
    ).toLowerCase();
    return {
      componentName: dataComponent.name,
      filePath: `app/components/${pathSegments}.html.erb`
    };
  }
  return null;
};

// src/rails-context.ts
var formatStackContext = (stimulus, turboFrame, partial, viewComponent) => {
  const lines = [];
  if (stimulus) {
    for (let i = 0; i < stimulus.controllers.length; i++) {
      lines.push(
        `
  in ${stimulus.controllers[i]} (at ${stimulus.filePaths[i]})`
      );
    }
    if (stimulus.actions.length > 0) {
      lines.push(`
  actions: ${stimulus.actions.join(", ")}`);
    }
    if (stimulus.targets.length > 0) {
      lines.push(`
  targets: ${stimulus.targets.join(", ")}`);
    }
  }
  if (partial) {
    const label = partial.type === "partial" ? "partial" : "template";
    lines.push(`
  in ${label} (at ${partial.filePath})`);
  }
  if (viewComponent) {
    lines.push(
      `
  in ${viewComponent.componentName} (at ${viewComponent.filePath})`
    );
  }
  if (turboFrame) {
    const src = turboFrame.src ? `, src="${turboFrame.src}"` : "";
    lines.push(`
  in turbo-frame#${turboFrame.id}${src}`);
  }
  return lines.join("");
};
var resolveDisplayName = (stimulus, turboFrame, partial, viewComponent) => {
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
var resolvePrimaryFilePath = (stimulus, partial, viewComponent) => {
  if (partial) return partial.filePath;
  if (stimulus && stimulus.filePaths.length > 0) return stimulus.filePaths[0];
  if (viewComponent) return viewComponent.filePath;
  return null;
};
var getRailsContext = (element) => {
  const stimulus = detectStimulus(element);
  const turboFrame = detectTurboFrame(element);
  const partial = detectRailsPartial(element);
  const viewComponent = detectViewComponent(element);
  if (!stimulus && !turboFrame && !partial && !viewComponent) {
    return null;
  }
  const displayName = resolveDisplayName(stimulus, turboFrame, partial, viewComponent) ?? "unknown";
  const primaryFilePath = resolvePrimaryFilePath(stimulus, partial, viewComponent) ?? "";
  const stackContext = formatStackContext(
    stimulus,
    turboFrame,
    partial,
    viewComponent
  );
  return {
    displayName,
    primaryFilePath,
    stackContext,
    stimulus,
    turboFrame,
    partial,
    viewComponent
  };
};

// src/rails-plugin.ts
var railsPlugin = {
  name: "rails",
  options: {
    freezeReactUpdates: false
  },
  hooks: {
    /**
     * Append Rails context lines to the copied snippet.
     *
     * Example output:
     *   <div data-controller="dropdown" class="relative">
     *     <button data-action="click->dropdown#toggle">Open</button>
     *   </div>
     *     in dropdown (at app/javascript/controllers/dropdown_controller.js)
     *     in _dropdown.html.erb (at app/views/shared/_dropdown.html.erb)
     */
    transformSnippet(snippet, element) {
      const context = getRailsContext(element);
      if (!context || !context.stackContext) return snippet;
      return `${snippet}${context.stackContext}`;
    },
    /**
     * Set filePath and componentName on the action context so the element label
     * and context menu display Rails-specific information.
     */
    transformActionContext(context) {
      const railsContext = getRailsContext(context.element);
      if (!railsContext) return context;
      return {
        ...context,
        filePath: railsContext.primaryFilePath || context.filePath,
        componentName: railsContext.displayName || context.componentName
      };
    },
    /**
     * Enrich the agent context payload with Rails-specific information.
     * This is sent to AI coding agents (Claude Code, Cursor, etc.).
     */
    transformAgentContext(context, elements) {
      if (elements.length === 0) return context;
      const railsContexts = elements.map(getRailsContext).filter((ctx) => ctx !== null);
      if (railsContexts.length === 0) return context;
      const enrichedContent = context.content.map((content, i) => {
        const railsCtx = railsContexts[i];
        if (!railsCtx?.stackContext) return content;
        return `${content}${railsCtx.stackContext}`;
      });
      return {
        ...context,
        content: enrichedContent
      };
    },
    /**
     * Handle opening Rails files in the editor.
     * Returns true if handled, preventing default behavior.
     */
    onOpenFile(filePath) {
      if (!filePath.startsWith("app/") && !filePath.startsWith("config/") && !filePath.startsWith("lib/")) {
        return;
      }
      const url = `vscode://file/${filePath}`;
      window.open(url, "_blank");
      return true;
    }
  }
};

// src/index.ts
if (typeof window !== "undefined") {
  const register = (api) => {
    api.registerPlugin(railsPlugin);
  };
  if (window.__REACT_GRAB__) {
    register(window.__REACT_GRAB__);
  }
  window.addEventListener("react-grab:init", (event) => {
    register(event.detail);
  });
}

exports.detectRailsPartial = detectRailsPartial;
exports.detectStimulus = detectStimulus;
exports.detectTurboFrame = detectTurboFrame;
exports.detectViewComponent = detectViewComponent;
exports.getRailsContext = getRailsContext;
exports.railsPlugin = railsPlugin;
