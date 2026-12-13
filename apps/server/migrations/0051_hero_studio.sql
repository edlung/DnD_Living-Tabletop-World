-- A paid click belongs to the player and draft that issued it. Concurrent retries reuse it.
CREATE TABLE ltw_hero_studio_requests (
  campaign_id text NOT NULL, actor_id text NOT NULL, request_id uuid NOT NULL,
  creation_id uuid NOT NULL, kind text NOT NULL CHECK (kind IN ('portrait','words','creation')),
  digest text NOT NULL, result jsonb, content_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign_id, actor_id, request_id)
);
-- A character receives its selected portrait and initial private history exactly once.
CREATE TABLE ltw_hero_editions (
  campaign_id text NOT NULL, character_id text NOT NULL, content_hash text,
  PRIMARY KEY (campaign_id, character_id)
);
