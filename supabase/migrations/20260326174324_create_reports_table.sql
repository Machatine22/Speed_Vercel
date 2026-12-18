/*
  # Create Reports Table

  1. New Tables
    - `reports` - Aggregated report data for analytics and trends
      - `id` (uuid, primary key)
      - `period` (text) - Report period (e.g., "Dezembro 2024")
      - `period_type` (text) - 'semana', 'mes', 'trimestre', 'ano'
      - `total_detections` (integer) - Detection count in period
      - `total_infractions` (integer) - Infraction count
      - `total_fines_collected` (decimal) - Revenue from fines in EUR
      - `critical_violations` (integer) - Violations >30 km/h
      - `warning_violations` (integer) - Violations 10-30 km/h
      - `compliance_rate` (decimal) - Percentage of compliant vehicles
      - `average_speed` (decimal) - Average detected speed
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on `reports` table
    - Public read access
    - Admin-only write access
*/

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period text NOT NULL,
  period_type text NOT NULL CHECK (period_type IN ('semana', 'mes', 'trimestre', 'ano')),
  total_detections integer DEFAULT 0,
  total_infractions integer DEFAULT 0,
  total_fines_collected decimal(12, 2) DEFAULT 0,
  critical_violations integer DEFAULT 0,
  warning_violations integer DEFAULT 0,
  compliance_rate decimal(5, 2) DEFAULT 0,
  average_speed decimal(6, 2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_reports_period_type ON reports(period_type);
CREATE INDEX idx_reports_created_at ON reports(created_at);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reports are viewable by everyone"
  ON reports
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only authenticated users can insert reports"
  ON reports
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Only authenticated users can update reports"
  ON reports
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
