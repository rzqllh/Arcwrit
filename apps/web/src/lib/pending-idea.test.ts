import { beforeEach, describe, expect, it } from "vitest";

import {
  clearPendingIdea,
  readPendingIdea,
  savePendingIdea,
} from "./pending-idea";

describe("pending idea", () => {
  beforeEach(() => sessionStorage.clear());

  it("stores and restores trimmed text for the current tab", () => {
    savePendingIdea("  Aplikasi kasir kedai kecil  ");

    expect(readPendingIdea()).toBe("Aplikasi kasir kedai kecil");
  });

  it("does not retain an empty idea", () => {
    savePendingIdea("   ");

    expect(readPendingIdea()).toBeNull();
  });

  it("clears a recovered idea", () => {
    savePendingIdea("Dashboard stok");
    clearPendingIdea();

    expect(readPendingIdea()).toBeNull();
  });
});
