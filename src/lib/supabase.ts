import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Client-side Supabase client (uses anon key, respects RLS)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side Supabase client (uses service role key, bypasses RLS)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// ============================================
// Type Definitions
// ============================================

export interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'active' | 'inactive' | 'error';
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'admin' | 'security' | 'observer';
  created_at: string;
}

export interface CameraContact {
  id: string;
  camera_id: string;
  contact_id: string;
}

export interface Incident {
  id: string;
  camera_id: string | null;
  threat_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  frame_url: string;
  ai_analysis: ThreatAnalysis;
  confidence: number;
  notified: boolean;
  detected_at: string;
  // Joined fields
  cameras?: Camera;
}

export interface ThreatAnalysis {
  is_threat: boolean;
  threat_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  confidence: number;
  details?: string;
}
