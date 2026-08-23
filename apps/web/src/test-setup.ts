// @ts-expect-error Node.js built-in module available at runtime in Vitest
import { createRequire } from "node:module";
import React from "react";

const require = createRequire(import.meta.url);
const CjsReact = require("react");

// Bridge React 19 Client Internals between Vite SSR ESM and CJS instances
const esmInternals = (React as any).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
const cjsInternals = CjsReact.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

if (esmInternals && cjsInternals && esmInternals !== cjsInternals) {
  const keys = new Set([
    ...Object.keys(esmInternals),
    ...Object.keys(cjsInternals),
    "H",
    "A",
    "T",
    "S",
  ]);
  for (const key of keys) {
    Object.defineProperty(esmInternals, key, {
      get() {
        return cjsInternals[key];
      },
      set(v) {
        cjsInternals[key] = v;
      },
      configurable: true,
      enumerable: true,
    });
  }
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

