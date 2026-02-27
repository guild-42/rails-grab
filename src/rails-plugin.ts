import type { Plugin } from "react-grab";
import { getRailsContext } from "./rails-context.js";

/**
 * Rails plugin for react-grab.
 *
 * Detects Rails 8 constructs (Stimulus controllers, Turbo Frames, ERB partials,
 * ViewComponents) and enriches the overlay label, copied snippet, and agent context
 * with Rails-specific information.
 */
export const railsPlugin: Plugin = {
  name: "rails",
  options: {
    freezeReactUpdates: false,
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
    transformSnippet(snippet: string, element: Element): string {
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
        componentName: railsContext.displayName || context.componentName,
      };
    },

    /**
     * Enrich the agent context payload with Rails-specific information.
     * This is sent to AI coding agents (Claude Code, Cursor, etc.).
     */
    transformAgentContext(context, elements) {
      if (elements.length === 0) return context;

      const railsContexts = elements
        .map(getRailsContext)
        .filter((ctx): ctx is NonNullable<typeof ctx> => ctx !== null);

      if (railsContexts.length === 0) return context;

      // Append Rails context to each content entry
      const enrichedContent = context.content.map((content, i) => {
        const railsCtx = railsContexts[i];
        if (!railsCtx?.stackContext) return content;
        return `${content}${railsCtx.stackContext}`;
      });

      return {
        ...context,
        content: enrichedContent,
      };
    },

    /**
     * Handle opening Rails files in the editor.
     * Returns true if handled, preventing default behavior.
     */
    onOpenFile(filePath: string): boolean | void {
      // Only handle Rails-convention paths
      if (
        !filePath.startsWith("app/") &&
        !filePath.startsWith("config/") &&
        !filePath.startsWith("lib/")
      ) {
        return;
      }

      // Use vscode:// protocol to open the file
      const url = `vscode://file/${filePath}`;
      window.open(url, "_blank");
      return true;
    },
  },
};
