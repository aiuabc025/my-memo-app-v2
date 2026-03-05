/*
  # Create executed memos table

  1. New Tables
    - `executed_memos`
      - `id` (uuid, primary key) - Unique identifier for each executed memo
      - `content` (text) - The memo content that was successfully executed
      - `completed_at` (timestamptz) - Timestamp when the memo was completed
      - `created_at` (timestamptz) - Timestamp when the record was created
  
  2. Security
    - Enable RLS on `executed_memos` table
    - Add policy for public access (no auth required for this app)
    
  3. Indexes
    - Index on `completed_at` for efficient ordering
*/

CREATE TABLE IF NOT EXISTS executed_memos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL,
  completed_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE executed_memos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access"
  ON executed_memos
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow public insert access"
  ON executed_memos
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow public delete access"
  ON executed_memos
  FOR DELETE
  TO anon
  USING (true);

CREATE INDEX IF NOT EXISTS idx_executed_memos_completed_at 
  ON executed_memos(completed_at DESC);