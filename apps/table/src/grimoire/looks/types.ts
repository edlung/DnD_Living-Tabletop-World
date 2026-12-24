import type { AirKind } from '../world/air.ts';
import type { Vec3 } from '../world/vec.ts';

/** What a campaign's dress is named by (`dresses.ts`); without a word of how it is put on. */
export type Face = 'gothic' | 'tale' | 'legend' | 'classic' | 'print' | 'machine';
export interface DressData {
  readonly face: Face;
  /** The colour of its wax, `#rrggbb`: seals, first letters and the ink of what can be pressed. */
  readonly wax: string;
  /** The colour of its lamps. */
  readonly warm?: Vec3;
  readonly air?: AirKind;
  /** How much hangs in the air, and its paint. */
  readonly much?: number;
  readonly grain?: Vec3;
}
