import type { Store } from "./store";

/**
 * A store that reads as usual and writes nothing, for previewing another time (lib/clock.ts):
 * what is built for a pretend date must not be kept for real visitors.
 */
export class ReadOnlyStore implements Store {
  constructor(private readonly inner: Store) {}
  get kind() {
    return this.inner.kind;
  }
  getRaw(key: string) {
    return this.inner.getRaw(key);
  }
  async putRaw() {}
  list(folder: string) {
    return this.inner.list(folder);
  }
  async remove() {}
}
