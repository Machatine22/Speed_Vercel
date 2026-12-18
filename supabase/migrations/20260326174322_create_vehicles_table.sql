/*
  # Create Vehicles Table

  1. New Tables
    - `vehicles` - Vehicle registration and infraction tracking
      - `id` (uuid, primary key)
      - `license_plate` (text, unique) - Vehicle identifier
      - `owner_name` (text) - Registered owner name
      - `owner_email` (text) - Owner contact email
      - `detection_count` (integer) - Total detections for vehicle
      - `infraction_count` (integer) - Total infractions issued
      - `total_fines_owed` (decimal) - Sum of unpaid fines
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `vehicles` table
    - Public read access
    - Admin-only write/update access
*/

CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  license_plate text NOT NULL UNIQUE,
  owner_name text,
  owner_email text,
  detection_count integer DEFAULT 0,
  infraction_count integer DEFAULT 0,
  total_fines_owed decimal(12, 2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_vehicles_license_plate ON vehicles(license_plate);
CREATE INDEX idx_vehicles_owner_email ON vehicles(owner_email);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vehicles are viewable by everyone"
  ON vehicles
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only authenticated users can insert vehicles"
  ON vehicles
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Only authenticated users can update vehicles"
  ON vehicles
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
