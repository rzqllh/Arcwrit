import { describe, expect, it } from "vitest";
import {
  AbuseControlError,
  GlobalCircuitBreaker,
  UserConcurrencyLock,
} from "./abuse-controls";

describe("Abuse Controls & Concurrency Locks", () => {
  const USER_A = "271a583a-92ca-45d7-a1ab-e1bb9cb92065";
  const USER_B = "371a583a-92ca-45d7-a1ab-e1bb9cb92066";

  it("acquires and releases exclusive lock for a user", () => {
    const lock = new UserConcurrencyLock();
    expect(lock.isLocked(USER_A)).toBe(false);

    const release = lock.acquire(USER_A);
    expect(lock.isLocked(USER_A)).toBe(true);
    expect(lock.isLocked(USER_B)).toBe(false);

    // Cannot acquire twice simultaneously for same user
    expect(() => lock.acquire(USER_A)).toThrowError(AbuseControlError);

    // Other user can acquire
    const releaseB = lock.acquire(USER_B);
    expect(lock.isLocked(USER_B)).toBe(true);

    release();
    expect(lock.isLocked(USER_A)).toBe(false);
    expect(lock.isLocked(USER_B)).toBe(true);

    releaseB();
    expect(lock.isLocked(USER_B)).toBe(false);
  });

  it("circuit breaker halts requests when tripped", () => {
    const breaker = new GlobalCircuitBreaker();
    expect(() => breaker.check()).not.toThrow();

    breaker.trip("Upstream incident");
    expect(breaker.isOpen()).toBe(true);
    expect(() => breaker.check()).toThrowError(AbuseControlError);

    breaker.reset();
    expect(breaker.isOpen()).toBe(false);
    expect(() => breaker.check()).not.toThrow();
  });
});
