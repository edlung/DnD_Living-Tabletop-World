/**
 * A slow device keeps the table alive by showing less of it: first fewer points of the glass, then
 * without what the varnish gives back and what hangs in the air, then fewer points still. It never
 * goes back up by itself: a picture that changes its sharpness to and fro is worse than a plain one.
 */
export const PLAIN = 3;
const LOOKED = 50;
/** Milliseconds a frame may take on the whole before the table shows less. */
const SLOW = 1000 / 26;
/** A device far too slow is not kept waiting: so many milliseconds are enough to tell, and it skips a step. */
const ENOUGH = 2200;
const FEW = 6;
const CRAWLS = 90;
const AWAY = 600;

export class Pace {
  #level = 0;
  #frames = 0;
  #sum = 0;
  #long = 0;

  /** 0: everything; 3: the least. */
  get level(): number {
    return this.#level;
  }

  /** The most points across the glass. */
  get most(): number {
    return [1920, 1440, 1280, 960][this.#level] ?? 960;
  }

  /** Mirrors, halos and what hangs in the air. */
  get rich(): boolean {
    return this.#level < 2;
  }

  /** The device is known to be slow before its first frame. */
  least(): void {
    this.#level = PLAIN;
  }

  /** A frame took so long; true when the table is to show less from now on. */
  took(seconds: number): boolean {
    if (this.#level >= PLAIN) return false;
    const ms = seconds * 1000;
    // A page that was away comes back with one long frame: that says nothing of the device. Two in a
    // row do, however long: a hidden page draws none at all.
    this.#long = ms > AWAY ? this.#long + 1 : 0;
    if (this.#long === 1) return false;
    this.#frames += 1;
    this.#sum += ms;
    if (this.#frames < LOOKED && (this.#sum < ENOUGH || this.#frames < FEW)) return false;
    const mean = this.#sum / this.#frames;
    const slow = mean > SLOW;
    this.#frames = 0;
    this.#sum = 0;
    if (slow) this.#level = Math.min(PLAIN, this.#level + (mean > CRAWLS ? 2 : 1));
    return slow;
  }
}
