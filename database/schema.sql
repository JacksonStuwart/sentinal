-- ============================================
-- SENTINEL — Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CAMERAS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS cameras (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Unknown',
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'error')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- CONTACTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT NULL,
  role TEXT NOT NULL DEFAULT 'observer' CHECK (role IN ('admin', 'security', 'observer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- CAMERA-CONTACTS JUNCTION TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS camera_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  camera_id UUID NOT NULL REFERENCES cameras(id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  UNIQUE(camera_id, contact_id)
);

-- ============================================
-- INCIDENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  camera_id UUID REFERENCES cameras(id) ON DELETE SET NULL,
  threat_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  description TEXT NOT NULL,
  frame_url TEXT NOT NULL,
  ai_analysis JSONB DEFAULT '{}',
  confidence REAL DEFAULT 0.0,
  notified BOOLEAN DEFAULT FALSE,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_incidents_camera_id ON incidents(camera_id);
CREATE INDEX IF NOT EXISTS idx_incidents_detected_at ON incidents(detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_severity ON incidents(severity);
CREATE INDEX IF NOT EXISTS idx_camera_contacts_camera ON camera_contacts(camera_id);
CREATE INDEX IF NOT EXISTS idx_camera_contacts_contact ON camera_contacts(contact_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE cameras ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE camera_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;

-- Allow all operations for authenticated and anon users (adjust for production)
CREATE POLICY "Allow all on cameras" ON cameras FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on contacts" ON contacts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on camera_contacts" ON camera_contacts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on incidents" ON incidents FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- STORAGE BUCKET
-- ============================================
-- Run this in Supabase Dashboard > Storage > Create Bucket
-- Bucket name: incident-frames
-- Public: Yes (so frames can be displayed in the dashboard)

-- ============================================
-- REALTIME
-- ============================================
-- Enable Realtime for incidents table:
-- Supabase Dashboard > Database > Replication > Enable for 'incidents' table

-- ============================================
-- SEED DATA (Optional — for testing)
-- ============================================
INSERT INTO cameras (name, location, status) VALUES
  ('Main Entrance', 'Building A - Front Door', 'active'),
  ('Parking Lot', 'Building A - Lot B', 'active'),
  ('Server Room', 'Building A - Floor 2', 'inactive');

INSERT INTO contacts (name, email, phone, role) VALUES
  ('Security Admin', 'admin@example.com', '+1234567890', 'admin'),
  ('Guard Station', 'guard@example.com', '+0987654321', 'security');

-- Assign contacts to cameras
INSERT INTO camera_contacts (camera_id, contact_id)
SELECT c.id, co.id
FROM cameras c, contacts co
WHERE c.name = 'Main Entrance' AND co.role = 'admin';

INSERT INTO camera_contacts (camera_id, contact_id)
SELECT c.id, co.id
FROM cameras c, contacts co
WHERE c.name = 'Main Entrance' AND co.role = 'security';

INSERT INTO camera_contacts (camera_id, contact_id)
SELECT c.id, co.id
FROM cameras c, contacts co
WHERE c.name = 'Parking Lot' AND co.role = 'security';
