import { describe, it, expect } from "vitest";
import { motionTokens } from "./motion";

describe("Motion Tokens", () => {
  it("defines standard motion duration tokens", () => {
    expect(motionTokens.duration.instant).toBe(0.12);
    expect(motionTokens.duration.quick).toBe(0.2);
    expect(motionTokens.duration.normal).toBe(0.32);
    expect(motionTokens.duration.emphasis).toBe(0.56);
  });

  it("provides zero duration fallbacks for reduced motion", () => {
    expect(motionTokens.reducedMotion.duration.instant).toBe(0);
    expect(motionTokens.reducedMotion.duration.quick).toBe(0);
    expect(motionTokens.reducedMotion.duration.normal).toBe(0);
    expect(motionTokens.reducedMotion.duration.emphasis).toBe(0);
  });
});
