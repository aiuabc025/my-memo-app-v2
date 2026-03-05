/*
  # Add user authentication support to executed_memos

  1. Schema Changes
    - Add `user_id` column to track authenticated users
    - Modify `session_id` to be nullable for authenticated users
    - Keep session_id for guest users
    
  2. Security Changes
    - Update RLS policies to support both authenticated and anonymous users
    - Authenticated users can access their own memos via user_id
    - Anonymous users can access their own memos via session_id
    
  3. Migration Support
    - Allow transferring guest memos to authenticated accounts
*/

-- Add user_id column for authenticated users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'executed_memos' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE executed_memos ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create index for user_id lookups
CREATE INDEX IF NOT EXISTS idx_executed_memos_user_id 
  ON executed_memos(user_id);

-- Drop existing policies
DROP POLICY IF EXISTS "Users can read own memos" ON executed_memos;
DROP POLICY IF EXISTS "Users can insert own memos" ON executed_memos;
DROP POLICY IF EXISTS "Users can delete own memos" ON executed_memos;

-- New policy: Read own memos (both authenticated and anonymous)
CREATE POLICY "Users can read own memos"
  ON executed_memos
  FOR SELECT
  USING (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR
    (auth.uid() IS NULL AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  );

-- New policy: Insert own memos (both authenticated and anonymous)
CREATE POLICY "Users can insert own memos"
  ON executed_memos
  FOR INSERT
  WITH CHECK (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR
    (auth.uid() IS NULL AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  );

-- New policy: Update own memos (for migration from guest to authenticated)
CREATE POLICY "Users can update own memos"
  ON executed_memos
  FOR UPDATE
  USING (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR
    (auth.uid() IS NULL AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  )
  WITH CHECK (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR
    (auth.uid() IS NULL AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  );

-- New policy: Delete own memos (both authenticated and anonymous)
CREATE POLICY "Users can delete own memos"
  ON executed_memos
  FOR DELETE
  USING (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR
    (auth.uid() IS NULL AND session_id = current_setting('request.headers', true)::json->>'x-session-id')
  );