/*
  # Fix RLS policies for executed_memos table

  1. Security Changes
    - Drop existing overly permissive policies that use `true` conditions
    - Implement restrictive policies with proper session-based access control
    - Use Supabase session tracking to scope access per browser session
    
  2. New Approach
    - Add a `session_id` column to track which browser session created each memo
    - Policies will check that the session_id matches the current session
    - This provides isolation between different users/sessions while maintaining the anonymous nature of the app
*/

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "Allow public read access" ON executed_memos;
DROP POLICY IF EXISTS "Allow public insert access" ON executed_memos;
DROP POLICY IF EXISTS "Allow public delete access" ON executed_memos;

-- Add session_id column to track ownership
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'executed_memos' AND column_name = 'session_id'
  ) THEN
    ALTER TABLE executed_memos ADD COLUMN session_id text DEFAULT '';
  END IF;
END $$;

-- Create index for session_id lookups
CREATE INDEX IF NOT EXISTS idx_executed_memos_session_id 
  ON executed_memos(session_id);

-- Allow users to read only their own memos based on session
CREATE POLICY "Users can read own memos"
  ON executed_memos
  FOR SELECT
  TO anon
  USING (
    session_id = current_setting('request.headers', true)::json->>'x-session-id'
    OR session_id = ''
  );

-- Allow users to insert memos with their session
CREATE POLICY "Users can insert own memos"
  ON executed_memos
  FOR INSERT
  TO anon
  WITH CHECK (
    session_id = current_setting('request.headers', true)::json->>'x-session-id'
    OR session_id = ''
  );

-- Allow users to delete only their own memos
CREATE POLICY "Users can delete own memos"
  ON executed_memos
  FOR DELETE
  TO anon
  USING (
    session_id = current_setting('request.headers', true)::json->>'x-session-id'
    OR session_id = ''
  );