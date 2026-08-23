export class AbuseControlError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AbuseControlError";
  }
}

export class UserConcurrencyLock {
  private activeLocks: Set<string> = new Set();

  /**
   * Attempts to acquire an exclusive generation lock for a user.
   * Returns a release function if successful, or throws CONCURRENCY_LIMIT_EXCEEDED.
   */
  acquire(userId: string): () => void {
    if (this.activeLocks.has(userId)) {
      throw new AbuseControlError(
        "CONCURRENCY_LIMIT_EXCEEDED",
        "Ada proses generasi AI yang sedang berjalan untuk akun Anda. Harap tunggu hingga selesai.",
      );
    }

    this.activeLocks.add(userId);

    let released = false;
    return () => {
      if (!released) {
        released = true;
        this.activeLocks.delete(userId);
      }
    };
  }

  isLocked(userId: string): boolean {
    return this.activeLocks.has(userId);
  }
}

export class GlobalCircuitBreaker {
  private isTripped = false;
  private tripReason = "";

  trip(reason = "Circuit breaker aktif.") {
    this.isTripped = true;
    this.tripReason = reason;
  }

  reset() {
    this.isTripped = false;
    this.tripReason = "";
  }

  check() {
    if (this.isTripped) {
      throw new AbuseControlError(
        "CIRCUIT_BREAKER_ACTIVE",
        `Layanan AI sementara dinonaktifkan: ${this.tripReason || "Maintenance"}`,
      );
    }
  }

  isOpen(): boolean {
    return this.isTripped;
  }
}
