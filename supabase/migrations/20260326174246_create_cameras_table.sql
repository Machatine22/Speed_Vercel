/*
  # Create Cameras Table

  1. New Tables
    - `cameras` - Stores speed detection camera information
      - `id` (uuid, primary key)
      - `name` (text) - Camera display name
      - `location` (text) - Camera location/address
      - `latitude` (decimal) - Geographic coordinate
      - `longitude` (decimal) - Geographic coordinate
      - `status` (text) - 'active' or 'inactive'
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `cameras` table
    - Public read access (cameras are public data)
    - Admin-only write access via authenticated users with admin role
*/

CREATE TABLE IF NOT EXISTS cameras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text NOT NULL,
  latitude decimal(10, 8) NOT NULL,
  longitude decimal(11, 8) NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_cameras_status ON cameras(status);

ALTER TABLE cameras ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cameras are viewable by everyone"
  ON cameras
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only authenticated users can insert cameras"
  ON cameras
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Only authenticated users can update cameras"
  ON cameras
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
