-- Row-level security for every user-owned table.
-- The app switches to the unprivileged trove_app role inside each user transaction
-- (see withUser in src/db/index.ts) and sets app.user_id. Policies only expose that user's rows.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'trove_app') THEN
    CREATE ROLE trove_app NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT trove_app TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO trove_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON collections, websites, api_tokens, connection_activity, preferences TO trove_app;
--> statement-breakpoint
GRANT SELECT ("id", "name", "email", "image", "created_at") ON "user" TO trove_app;
--> statement-breakpoint
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['collections','websites','api_tokens','connection_activity','preferences'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS owner_only ON %I', t);
    EXECUTE format(
      'CREATE POLICY owner_only ON %I TO trove_app USING (user_id = current_setting(''app.user_id'', true)) WITH CHECK (user_id = current_setting(''app.user_id'', true))',
      t
    );
  END LOOP;
END
$$;
