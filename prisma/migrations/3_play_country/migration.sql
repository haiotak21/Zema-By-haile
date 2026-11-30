-- Country of each counted play (for artist listener-location stats). Nullable: older plays stay unknown.
ALTER TABLE "PlayEvent" ADD COLUMN "country" VARCHAR(2);
