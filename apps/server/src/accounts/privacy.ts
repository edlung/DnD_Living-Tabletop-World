import type { StudioStore } from '../characters/studio-store.ts';
import { randomBytes } from 'node:crypto';

import type {
  AccountBackstoryLine,
  AccountCampaignData,
  AccountChatLine,
  AccountNoteLine,
  AccountKeepsakeLine,
  AccountReflectionLine,
  AccountDataResponse,
  AccountRollLine,
} from '@ltw/contracts';
import { commanderOf, type WorldEngine } from '@ltw/domain';

import type { CredentialStore } from '../auth/credential-store.ts';
import type { ChatStore } from '../chat/chat-store.ts';
import type { EndingStore } from '../ending/ending-store.ts';
import type { NoteStore } from '../notes/note-store.ts';
import type { ReflectionStore } from '../reflections/reflection-store.ts';
import type { TableStore } from '../dice/table-store.ts';
import type { AccountRecord, AccountStore } from './account-store.ts';
import { campaignsOf } from './accounts.ts';
import { hashPassword } from './passwords.ts';

/**
 * A person's data (docs/adr/0062-account-privacy.md §2–3): a copy of what the account holds and
 * wrote, and the account forgotten. The copy has the account, its sign-ins (when, never a token),
 * and for each campaign its characters, the chat it wrote and the rolls it made: a player's as
 * their characters, a DM's as the DM (or the people and creatures the DM plays). Never a password
 * hash, a token or anyone else's message.
 */
export interface PrivacyDependencies {
  readonly engine: WorldEngine;
  readonly accounts: AccountStore;
  readonly credentials: CredentialStore;
  readonly chat: ChatStore;
  readonly table: TableStore;
  readonly reflections: ReflectionStore;
  /** A campaign's end and keepsakes (ADR 0072 §2); a composition without them copies none. */
  readonly ending?: EndingStore;
  /** Backstories and private notes (ADR 0073 §5); a composition without them copies none. */
  readonly notes?: NoteStore;
  readonly studio?: Pick<StudioStore, 'forgetOwner'>;
}

/** How much of a campaign's chat and rolls a copy reads: the newest, when there are more. */
const HISTORY_LIMIT = 10_000;
/** A forgotten account's name, as the table sees it. */
export const FORGOTTEN_NAME = 'Deleted account';

export async function accountData(
  deps: PrivacyDependencies,
  account: AccountRecord,
  now: string,
): Promise<AccountDataResponse> {
  const campaigns: AccountCampaignData[] = [];
  const seats = await deps.accounts.seats(account.accountId);
  for (const campaign of await campaignsOf(deps.engine, seats)) {
    const state = (await deps.engine.load(campaign.campaignId))?.state ?? null;
    const own = new Set(campaign.characters.map((character) => character.entityId));
    const kindOf = (who: string) => state?.entities.get(who)?.kind ?? null;
    const commander = (who: string) => (state === null ? null : commanderOf(state, who));
    // A DM speaks and rolls as the DM (null) or as the people and creatures the DM plays; a
    // player as their characters and the creatures those command. Never a character of anyone else.
    const theirs = (who: string | null) => {
      if (campaign.role === 'dm') {
        if (who === null) return true;
        const kind = kindOf(who);
        return (kind === 'npc' || kind === 'creature') && commander(who) === null;
      }
      if (who === null) return false;
      const by = commander(who);
      return own.has(who) || (by !== null && own.has(by));
    };
    const named = (who: string | null) =>
      who === null ? null : (state?.entities.get(who)?.name ?? who);
    const chat: AccountChatLine[] = (await deps.chat.recent(campaign.campaignId, HISTORY_LIMIT))
      .filter((line) => theirs(line.speakerId))
      .map((line) => ({
        at: line.at,
        channel: line.channel,
        voice: line.voice,
        speaker: named(line.speakerId),
        text: line.text,
      }));
    const rolls: AccountRollLine[] = (
      await deps.table.recentRolls(campaign.campaignId, HISTORY_LIMIT)
    )
      .filter((roll) => theirs(roll.rollerId))
      .map((roll) => ({
        at: roll.at,
        roller: named(roll.rollerId),
        subject: roll.subject,
        groups: roll.groups,
      }));
    // Stars and wishes (ADR 0071 §2): a player's own characters', a DM's own.
    const sessionTitle = (sessionId: string) => state?.sessions.get(sessionId)?.title ?? sessionId;
    const reflections: AccountReflectionLine[] = (
      await deps.reflections.ofCampaign(campaign.campaignId)
    )
      .filter((entry) =>
        campaign.role === 'dm' ? entry.authorId === null : own.has(entry.authorId ?? ''),
      )
      .map((entry) => ({
        at: entry.updatedAt,
        session: sessionTitle(entry.sessionId),
        author: named(entry.authorId),
        star: entry.star,
        wish: entry.wish,
      }));
    // What a player's own heroes keep from a finished adventure, and a DM's last words to the
    // table (ADR 0072 §2).
    const keepsakes: AccountKeepsakeLine[] =
      campaign.role === 'dm' || !deps.ending
        ? []
        : (await deps.ending.keepsakes(campaign.campaignId))
            .filter((kept) => own.has(kept.characterId))
            .map((kept) => ({
              at: kept.keptAt,
              hero: named(kept.characterId) ?? kept.characterId,
              label: kept.label,
              line: kept.line,
            }));
    // A player's own heroes' backstories, and the private notes this account's own seat wrote
    // (ADR 0073 §5): never a note of whoever held the seat before.
    const backstories: AccountBackstoryLine[] = [];
    const notes: AccountNoteLine[] = [];
    if (deps.notes) {
      if (campaign.role !== 'dm') {
        for (const character of campaign.characters) {
          const story = await deps.notes.backstory(campaign.campaignId, character.entityId);
          if (story) {
            backstories.push({ at: story.updatedAt, hero: character.name, body: story.body });
          }
        }
      }
      for (const seat of seats.filter((one) => one.campaignId === campaign.campaignId)) {
        for (const note of await deps.notes.notesOfOwner(campaign.campaignId, seat.actorId)) {
          notes.push({
            at: note.updatedAt,
            hero: named(note.characterId) ?? note.characterId,
            title: note.title,
            body: note.body,
          });
        }
      }
    }
    const closing =
      campaign.role === 'dm' && deps.ending
        ? ((await deps.ending.read(campaign.campaignId))?.line ?? null)
        : null;
    campaigns.push({
      campaignId: campaign.campaignId,
      name: campaign.name,
      role: campaign.role,
      language: campaign.language,
      characters: campaign.characters,
      chat,
      rolls,
      reflections,
      keepsakes,
      backstories,
      notes,
      closingLine: closing === '' ? null : closing,
    });
  }
  const sessions = (await deps.accounts.sessionsOf(account.accountId)).map((session) => ({
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    revokedAt: session.revokedAt,
  }));
  return {
    exportedAt: now,
    account: {
      login: account.login,
      displayName: account.displayName,
      createdAt: account.createdAt,
      passwordChangedAt: account.passwordChangedAt,
    },
    sessions,
    campaigns,
  };
}

/**
 * Forgets the person behind an account: the account keeps nothing of them (`AccountStore.forget`:
 * its sign-ins revoked, its seats gone), then the campaign sessions of those seats end — in that
 * order, so no new campaign session is opened from the account in between — and the private notes
 * those seats wrote are deleted. The characters stay in their worlds, their backstories with them:
 * the DM sees their seats empty. False when no free login was found (nothing is
 * written then).
 */
export async function forgetAccount(
  deps: Pick<PrivacyDependencies, 'accounts' | 'credentials' | 'notes' | 'studio'>,
  accountId: string,
  now: string,
): Promise<boolean> {
  const seats = await deps.accounts.seats(accountId);
  // A password nobody was ever told.
  const passwordHash = await hashPassword(randomBytes(32).toString('base64url'));
  let forgotten = false;
  for (let attempt = 0; attempt < 5 && !forgotten; attempt += 1) {
    const login = `deleted-${randomBytes(5).toString('hex')}`;
    forgotten = await deps.accounts.forget(
      accountId,
      { login, displayName: FORGOTTEN_NAME, passwordHash },
      now,
    );
  }
  if (!forgotten) return false;
  for (const seat of seats) {
    await deps.credentials.revokeActorSessions(seat.campaignId, seat.actorId, now);
    // The person's private notes go with them (ADR 0073 §5): nobody else could ever read them.
    await deps.notes?.forgetOwner(seat.campaignId, seat.actorId);
    await deps.studio?.forgetOwner(seat.campaignId, seat.actorId);
  }
  return true;
}
