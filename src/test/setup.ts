import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// The app never talks to the network during unit tests: publicApi treats a
// rejected fetch as "no external data", exactly like an offline browser.
vi.stubGlobal(
  'fetch',
  vi.fn(() => Promise.reject(new Error('network is disabled in tests'))),
);

// jsdom has no matchMedia; Motion uses it to respect prefers-reduced-motion.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Radix and Motion touch browser APIs that jsdom does not implement.
class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

vi.stubGlobal('ResizeObserver', ResizeObserverMock);
Element.prototype.scrollIntoView = vi.fn();
Element.prototype.hasPointerCapture = vi.fn(() => false);
Element.prototype.setPointerCapture = vi.fn();
Element.prototype.releasePointerCapture = vi.fn();

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});
