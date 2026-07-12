/** Coalesces identical work inside one Node.js process. */
export class SingleFlight {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  run<T>(key: string, work: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key);
    if (existing) {
      return existing as Promise<T>;
    }

    const pending = Promise.resolve().then(work);
    this.inFlight.set(key, pending);

    void pending.finally(() => {
      if (this.inFlight.get(key) === pending) {
        this.inFlight.delete(key);
      }
    });

    return pending;
  }

  get size(): number {
    return this.inFlight.size;
  }
}

