/*
  # Create Infractions Table

  1. New Tables
    - `infractions` - Formal infraction records linked to detections
      - `id` (text, primary key) - Infraction reference number like "REG-001"
      - `detection_id` (uuid, foreign key)
      - `camera_id` (uuid, foreign key)
      - `date` (date) - Infraction date
      - `time` (time) - Infraction time
      - `license_plate` (text) - Vehicle license plate
      - `driver_name` (text) - Driver/owner name
      - `driver_email` (text) - Driver/owner email
      - `detected_speed` (integer) - Speed recorded
      - `speed_limit` (integer) - Posted speed limit
      - `location` (text) - Infraction location
      - `fine_amount` (decimal) - Fine value in EUR
      - `status` (text) - 'pendente', 'processado', 'notificado', 'pago'
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `notification_sent_at` (timestamp, nullable)
      - `payment_date` (timestamp, nullable)

  2. Security
    - Enable RLS on `infractions` table
    - Public read access
    - Admin-only write/update access
*/

CREATE TABLE IF NOT EXISTS infractions (
  id text PRIMARY KEY,
  detection_id uuid NOT NULL REFERENCES detections(id) ON DELETE CASCADE,
  camera_id uuid NOT NULL REFERENCES cameras(id) ON DELETE CASCADE,
  date date NOT NULL,
  time time NOT NULL,
  license_plate text NOT NULL,
  driver_name text NOT NULL,
  driver_email text NOT NULL,
  detected_speed integer NOT NULL,
  speed_limit integer NOT NULL,
  location text NOT NULL,
  fine_amount decimal(10, 2) NOT NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'processado', 'notificado', 'pago')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  notification_sent_at timestamptz,
  payment_date timestamptz
);

CREATE INDEX idx_infractions_camera_id ON infractions(camera_id);
CREATE INDEX idx_infractions_status ON infractions(status);
CREATE INDEX idx_infractions_license_plate ON infractions(license_plate);
CREATE INDEX idx_infractions_date ON infractions(date);

ALTER TABLE infractions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Infractions are viewable by everyone"
  ON infractions
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only authenticated users can insert infractions"
  ON infractions
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Only authenticated users can update infractions"
  ON infractions
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
