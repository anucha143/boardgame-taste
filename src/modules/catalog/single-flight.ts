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

    const clear = () => {
      if (this.inFlight.get(key) === pending) {
        this.inFlight.delete(key);
      }
    };
    // Handle both branches explicitly so cleanup does not create an
    // unobserved rejected promise when upstream work fails.
    void pending.then(clear, clear);

    return pending;
  }

  get size(): number {
    return this.inFlight.size;
  }
}
