import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});

// jsdom has the <dialog> element but not its showModal() and close() methods,
// which real browsers have. These stand-ins copy what the tests rely on:
// opening sets `open` and moves focus to the first thing inside that can take
// it; closing clears `open`, fires "close", and puts focus back where it was.
// (Escape-to-close, the backdrop, and keeping the rest of the page out of reach
// are the browser's job, so the tests don't cover them.)
if (!HTMLDialogElement.prototype.showModal) {
  const FOCUSABLE = "[autofocus], button:not([disabled]), [href], input, select, textarea";
  const focusedBefore = new WeakMap<HTMLDialogElement, Element | null>();

  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    focusedBefore.set(this, document.activeElement);
    this.open = true;
    this.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event("close"));
    const previous = focusedBefore.get(this);
    if (previous instanceof HTMLElement) previous.focus();
  };
}

// jsdom has no matchMedia either. This stand-in answers "no" to every media
// query (so, for example, reduced motion is off), and never changes. A test
// that needs a different answer stubs window.matchMedia itself.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
