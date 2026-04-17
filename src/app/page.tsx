'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  FaVideo, 
  FaExclamationTriangle, 
  FaShieldAlt, 
  FaUserFriends,
  FaBolt,
  FaArrowRight,
  FaMapMarkerAlt
} from 'react-icons/fa';

interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'active' | 'inactive' | 'error';
  created_at: string;
}

interface Incident {
  id: string;
  camera_id: string | null;
  threat_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  frame_url: string;
  confidence: number;
  notified: boolean;
  detected_at: string;
  cameras?: { name: string; location: string };
}

interface Contact {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function DashboardPage() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [camRes, incRes, conRes] = await Promise.all([
          fetch('/api/cameras'),
          fetch('/api/incidents?limit=10'),
          fetch('/api/contacts'),
        ]);

        const camData = await camRes.json();
        const incData = await incRes.json();
        const conData = await conRes.json();

        setCameras(camData.cameras || []);
        setIncidents(incData.incidents || []);
        setContacts(conData.contacts || []);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const activeCameras = cameras.filter(c => c.status === 'active').length;
  const criticalIncidents = incidents.filter(i => i.severity === 'critical' || i.severity === 'high').length;
  const todayIncidents = incidents.filter(i => {
    const d = new Date(i.detected_at);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  const threatIcon = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  return (
    <div id="dashboard-page">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>Dashboard</h1>
            <p>Real-time surveillance overview and threat intelligence</p>
          </div>
          <Link href="/monitor" className="btn btn-primary" id="btn-start-monitoring">
            <FaBolt />
            Start Monitoring
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-glow" style={{ background: 'var(--accent-blue)' }}></div>
          <div className="stat-card-header">
            <span className="stat-card-label">Active Cameras</span>
            <div className="stat-card-icon" style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-blue)' }}>
              <FaVideo />
            </div>
          </div>
          <div className="stat-card-value">{loading ? '—' : activeCameras}</div>
          <div className="stat-card-subtitle">{cameras.length} total registered</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-glow" style={{ background: 'var(--severity-high)' }}></div>
          <div className="stat-card-header">
            <span className="stat-card-label">Total Incidents</span>
            <div className="stat-card-icon" style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--severity-high)' }}>
              <FaExclamationTriangle />
            </div>
          </div>
          <div className="stat-card-value">{loading ? '—' : incidents.length}</div>
          <div className="stat-card-subtitle">{todayIncidents} today</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-glow" style={{ background: 'var(--severity-critical)' }}></div>
          <div className="stat-card-header">
            <span className="stat-card-label">Critical Alerts</span>
            <div className="stat-card-icon" style={{ background: 'rgba(220, 38, 38, 0.1)', color: 'var(--severity-critical)' }}>
              <FaShieldAlt />
            </div>
          </div>
          <div className="stat-card-value">{loading ? '—' : criticalIncidents}</div>
          <div className="stat-card-subtitle">High & Critical severity</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-glow" style={{ background: 'var(--accent-violet)' }}></div>
          <div className="stat-card-header">
            <span className="stat-card-label">Alert Contacts</span>
            <div className="stat-card-icon" style={{ background: 'rgba(167, 139, 250, 0.1)', color: 'var(--accent-violet)' }}>
              <FaUserFriends />
            </div>
          </div>
          <div className="stat-card-value">{loading ? '—' : contacts.length}</div>
          <div className="stat-card-subtitle">Notification recipients</div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid-2">
        {/* Recent Incidents */}
        <div className="table-container">
          <div className="table-header">
            <h3>Recent Incidents</h3>
            <Link href="/incidents" className="btn btn-ghost btn-sm" id="btn-view-all-incidents">
              View All <FaArrowRight style={{ fontSize: '10px' }} />
            </Link>
          </div>
          {loading ? (
            <div style={{ padding: '20px' }}>
              {[1,2,3].map(i => (
                <div key={i} className="skeleton" style={{ height: '48px', marginBottom: '8px' }}></div>
              ))}
            </div>
          ) : incidents.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><FaShieldAlt /></div>
              <h3>All Clear</h3>
              <p>No incidents detected yet. Start monitoring to begin threat detection.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Threat</th>
                  <th>Severity</th>
                  <th>Camera</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {incidents.slice(0, 6).map((incident) => (
                  <tr key={incident.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {threatIcon(incident.threat_type)}
                    </td>
                    <td>
                      <span className={`badge badge-${incident.severity}`}>
                        {incident.severity}
                      </span>
                    </td>
                    <td>{incident.cameras?.name || 'Unknown'}</td>
                    <td className="text-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {timeAgo(incident.detected_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Cameras Status */}
        <div className="table-container">
          <div className="table-header">
            <h3>Camera Status</h3>
            <Link href="/settings" className="btn btn-ghost btn-sm" id="btn-manage-cameras">
              Manage <FaArrowRight style={{ fontSize: '10px' }} />
            </Link>
          </div>
          {loading ? (
            <div style={{ padding: '20px' }}>
              {[1,2,3].map(i => (
                <div key={i} className="skeleton" style={{ height: '48px', marginBottom: '8px' }}></div>
              ))}
            </div>
          ) : cameras.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><FaVideo /></div>
              <h3>No Cameras</h3>
              <p>Register a camera in Settings to get started.</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Location</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {cameras.map((camera) => (
                  <tr key={camera.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FaVideo style={{ color: 'var(--text-muted)', fontSize: '12px' }} />
                        {camera.name}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <FaMapMarkerAlt style={{ color: 'var(--text-muted)', fontSize: '10px' }} />
                        {camera.location}
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-${camera.status}`}>
                        {camera.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
