export interface TurboFrameInfo {
  id: string;
  src?: string;
}

/**
 * Walk up from the given element to find the nearest <turbo-frame> ancestor (or itself).
 */
const findTurboFrame = (element: Element): Element | null => {
  let current: Element | null = element;
  while (current) {
    if (current.tagName.toLowerCase() === "turbo-frame") {
      return current;
    }
    current = current.parentElement;
  }
  return null;
};

/**
 * Detect if an element is within a Turbo Frame and extract its id/src.
 */
export const detectTurboFrame = (element: Element): TurboFrameInfo | null => {
  const frame = findTurboFrame(element);
  if (!frame) return null;

  const id = frame.getAttribute("id");
  if (!id) return null;

  const src = frame.getAttribute("src") ?? undefined;
  return { id, src };
};
