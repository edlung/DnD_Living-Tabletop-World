-- The seated person who actually rolled, including when one person plays several heroes.
-- Earlier throws keep their original audience and have no attributed player.
ALTER TABLE ltw_table_rolls ADD COLUMN player_actor_id text;
CREATE INDEX ltw_table_rolls_public_player
  ON ltw_table_rolls (campaign_id, player_actor_id, position DESC)
  WHERE player_actor_id IS NOT NULL AND NOT hidden AND audience_id IS NULL;
