/** What has to arrive and can wait a moment goes out one after the other: the relay throws away what comes too fast. Pure: the time is handed in (s). */
export class Paced<T> {
  private line: T[] = []; private next = -Infinity;
  /** `every`: how long between two of them (s). */
  constructor(private every: number) {}
  add(all: readonly T[]) { this.line.push(...all); }
  clear() { this.line.length = 0; }
  due(now: number): T[] { if (!this.line.length || now < this.next) return []; this.next = now + this.every; return [this.line.shift()!]; }
}
