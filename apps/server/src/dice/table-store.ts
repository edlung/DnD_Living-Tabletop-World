import type { Check, RollGroup, RollMode, RollSubject } from '@ltw/contracts';

/**
 * The table's rolls and the DM's check requests (Stage 510, migration 0025): rolled by the server,
 * kept beside the world, never canonical history — a free roll or a check changes nothing in the
 * world until the DM decides it does.
 */
export interface TableRollRecord {
  readonly rollId: string;
  readonly campaignId: string;
  /** The rolling character; null is the DM. */
  readonly rollerId: string | null;
  /** The authenticated player, absent for earlier throws and for the DM rolling as a hero. */
  readonly playerActorId?: string;
  readonly subject: RollSubject;
  readonly groups: readonly RollGroup[];
  /** A DM roll the players do not see. */
  readonly hidden: boolean;
  /** Its faces were read off a player's own dice (migration 0031). */
  readonly entered: boolean;
  /** The one character who sees it besides the DM; null for the table. */
  readonly audienceId: string | null;
  /** The DM confirmed its entered faces (read with the roll; written apart, append-only). */
  readonly confirmed?: boolean;
  readonly requestId: string | null;
  readonly at: string;
  /** The roll this one replaces: Heroic Inspiration spent on a check (migration 0033). */
  readonly rerollOf?: string | null;
  /** A check's mode, to roll it again the same way (migration 0033); null for older rolls. */
  readonly mode?: RollMode | null;
}

export interface CheckRequestRecord {
  readonly requestId: string;
  readonly campaignId: string;
  /** A check asked of several at once shares a group (migration 0029); null alone. */
  readonly groupId: string | null;
  readonly characterId: string;
  readonly check: Check;
  readonly mode: RollMode;
  readonly dc: number | null;
  /** Asked in private: the answer is the DM's and this player's only (migration 0031). */
  readonly private: boolean;
  readonly status: 'open' | 'rolled' | 'cancelled';
  readonly rollId: string | null;
  readonly total: number | null;
  /** A condition on the character at the time of the linked roll. */
  readonly autoFail?: boolean;
  readonly at: string;
}

export interface TableStore {
  addRoll(record: TableRollRecord): Promise<void>;
  /** The latest rolls of a campaign, oldest first. */
  recentRolls(campaignId: string, limit: number): Promise<readonly TableRollRecord[]>;
  rollCursor(campaignId: string): Promise<string>;
  publicPlayerRolls(
    campaignId: string,
    actorId: string,
    after: string,
    limit: number,
  ): Promise<readonly TableRollRecord[]>;
  addRequest(record: CheckRequestRecord): Promise<void>;
  /** The latest requests of a campaign, newest first. */
  recentRequests(campaignId: string, limit: number): Promise<readonly CheckRequestRecord[]>;
  findRequest(campaignId: string, requestId: string): Promise<CheckRequestRecord | null>;
  /**
   * Records a request's roll and its roll in one step, only while the request is open: false when
   * it was answered or cancelled meanwhile (nothing is written then).
   */
  answerRequest(roll: TableRollRecord, total: number): Promise<boolean>;
  /** Cancels an open request; false when it is not open. */
  cancelRequest(campaignId: string, requestId: string): Promise<boolean>;
  /** One roll of a campaign, or null. */
  findRoll(campaignId: string, rollId: string): Promise<TableRollRecord | null>;
  /** The DM's word that an entered roll is what the dice showed; once is enough. */
  confirmRoll(campaignId: string, rollId: string, at: string): Promise<void>;
  /**
   * A check rolled again (`roll.rerollOf`, docs/adr/0046 §6): written once per roll it replaces,
   * and the request it answered takes the new total. False when it was rolled again meanwhile.
   */
  addReroll(roll: TableRollRecord, total: number): Promise<boolean>;
}

export class InMemoryTableStore implements TableStore {
  readonly #rolls: TableRollRecord[] = [];
  readonly #requests = new Map<string, CheckRequestRecord>();
  readonly #confirmed = new Set<string>();

  #withConfirmed(roll: TableRollRecord): TableRollRecord {
    return { ...roll, confirmed: this.#confirmed.has(`${roll.campaignId}\n${roll.rollId}`) };
  }

  addRoll(record: TableRollRecord): Promise<void> {
    this.#rolls.push(record);
    return Promise.resolve();
  }

  recentRolls(campaignId: string, limit: number): Promise<readonly TableRollRecord[]> {
    return Promise.resolve(
      this.#rolls
        .filter((roll) => roll.campaignId === campaignId)
        .slice(-limit)
        .map((roll) => this.#withConfirmed(roll)),
    );
  }

  rollCursor(campaignId: string): Promise<string> {
    return Promise.resolve(
      String(this.#rolls.findLastIndex((roll) => roll.campaignId === campaignId) + 1),
    );
  }

  publicPlayerRolls(campaignId: string, actorId: string, after: string, limit: number) {
    return Promise.resolve(
      this.#rolls
        .slice(Number(after))
        .filter(
          (roll) =>
            roll.campaignId === campaignId &&
            roll.playerActorId === actorId &&
            !roll.hidden &&
            roll.audienceId === null,
        )
        .slice(-limit)
        .map((roll) => this.#withConfirmed(roll)),
    );
  }

  findRoll(campaignId: string, rollId: string): Promise<TableRollRecord | null> {
    const roll = this.#rolls.find((one) => one.campaignId === campaignId && one.rollId === rollId);
    return Promise.resolve(roll ? this.#withConfirmed(roll) : null);
  }

  confirmRoll(campaignId: string, rollId: string): Promise<void> {
    this.#confirmed.add(`${campaignId}\n${rollId}`);
    return Promise.resolve();
  }

  addReroll(roll: TableRollRecord, total: number): Promise<boolean> {
    const taken = this.#rolls.some(
      (one) => one.campaignId === roll.campaignId && one.rerollOf === roll.rerollOf,
    );
    if (taken || !roll.rerollOf) return Promise.resolve(false);
    if (roll.requestId !== null) {
      const key = `${roll.campaignId}\n${roll.requestId}`;
      const asked = this.#requests.get(key);
      if (asked?.status !== 'rolled' || asked.rollId !== roll.rerollOf)
        return Promise.resolve(false);
      this.#requests.set(key, {
        ...asked,
        rollId: roll.rollId,
        total,
        autoFail: roll.groups[0]?.autoFail === true,
      });
    }
    this.#rolls.push(roll);
    return Promise.resolve(true);
  }

  addRequest(record: CheckRequestRecord): Promise<void> {
    this.#requests.set(`${record.campaignId}\n${record.requestId}`, record);
    return Promise.resolve();
  }

  recentRequests(campaignId: string, limit: number): Promise<readonly CheckRequestRecord[]> {
    return Promise.resolve(
      [...this.#requests.values()]
        .filter((request) => request.campaignId === campaignId)
        .reverse()
        .slice(0, limit),
    );
  }

  findRequest(campaignId: string, requestId: string): Promise<CheckRequestRecord | null> {
    return Promise.resolve(this.#requests.get(`${campaignId}\n${requestId}`) ?? null);
  }

  answerRequest(roll: TableRollRecord, total: number): Promise<boolean> {
    const key = `${roll.campaignId}\n${roll.requestId ?? ''}`;
    const request = this.#requests.get(key);
    if (request?.status !== 'open') return Promise.resolve(false);
    this.#requests.set(key, {
      ...request,
      status: 'rolled',
      rollId: roll.rollId,
      total,
      autoFail: roll.groups[0]?.autoFail === true,
    });
    this.#rolls.push(roll);
    return Promise.resolve(true);
  }

  cancelRequest(campaignId: string, requestId: string): Promise<boolean> {
    const key = `${campaignId}\n${requestId}`;
    const request = this.#requests.get(key);
    if (request?.status !== 'open') return Promise.resolve(false);
    this.#requests.set(key, { ...request, status: 'cancelled' });
    return Promise.resolve(true);
  }
}

/** An open short rest the DM called (Stage 530): players spend hit dice until the DM ends it. */
export interface RestRecord {
  readonly restId: string;
  readonly campaignId: string;
  readonly kind: 'short';
  readonly startedAt: string;
  readonly endedAt: string | null;
}

/** The DM's short rests (migration 0026): at most one open per campaign. */
export interface RestStore {
  openRest(campaignId: string): Promise<RestRecord | null>;
  /** False when a rest is already open (nothing is written then). */
  startRest(record: RestRecord): Promise<boolean>;
  /** False when that rest is not open. */
  endRest(campaignId: string, restId: string, at: string): Promise<boolean>;
}

export class InMemoryRestStore implements RestStore {
  readonly #rests: RestRecord[] = [];

  openRest(campaignId: string): Promise<RestRecord | null> {
    return Promise.resolve(
      this.#rests.find((rest) => rest.campaignId === campaignId && rest.endedAt === null) ?? null,
    );
  }

  async startRest(record: RestRecord): Promise<boolean> {
    if (await this.openRest(record.campaignId)) return false;
    this.#rests.push(record);
    return true;
  }

  endRest(campaignId: string, restId: string, at: string): Promise<boolean> {
    const index = this.#rests.findIndex(
      (rest) => rest.campaignId === campaignId && rest.restId === restId && rest.endedAt === null,
    );
    const rest = this.#rests[index];
    if (!rest) return Promise.resolve(false);
    this.#rests[index] = { ...rest, endedAt: at };
    return Promise.resolve(true);
  }
}
