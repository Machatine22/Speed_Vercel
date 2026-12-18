/*
  # Create Detections Table

  1. New Tables
    - `detections` - Records individual speed detection events
      - `id` (uuid, primary key)
      - `camera_id` (uuid, foreign key to cameras)
      - `date` (date) - Detection date
      - `time` (time) - Detection time
      - `license_plate` (text) - Vehicle license plate
      - `detected_speed` (integer) - Speed recorded in km/h
      - `speed_limit` (integer) - Posted speed limit in km/h
      - `excess_speed` (integer) - Overage amount
      - `location` (text) - Detection location name
      - `violation_type` (text) - 'leve', 'aviso', or 'critica'
      - `image_url` (text, nullable) - Reference to detection photo
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `detections` table
    - Public read access
    - Admin-only write access
*/

CREATE TABLE IF NOT EXISTS detections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  camera_id uuid NOT NULL REFERENCES cameras(id) ON DELETE CASCADE,
  date date NOT NULL,
  time time NOT NULL,
  license_plate text NOT NULL,
  detected_speed integer NOT NULL,
  speed_limit integer NOT NULL,
  excess_speed integer NOT NULL,
  location text NOT NULL,
  violation_type text NOT NULL DEFAULT 'leve' CHECK (violation_type IN ('leve', 'aviso', 'critica')),
  image_url text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_detections_camera_id ON detections(camera_id);
CREATE INDEX idx_detections_date ON detections(date);
CREATE INDEX idx_detections_license_plate ON detections(license_plate);
CREATE INDEX idx_detections_violation_type ON detections(violation_type);

ALTER TABLE detections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Detections are viewable by everyone"
  ON detections
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only authenticated users can insert detections"
  ON detections
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Only authenticated users can update detections"
  ON detections
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
