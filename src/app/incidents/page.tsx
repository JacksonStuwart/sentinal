'use client';

import { useState, useEffect } from 'react';
import { 
  FaExclamationTriangle,
  FaShieldAlt,
  FaChevronLeft,
  FaChevronRight,
  FaSearch,
  FaEnvelope,
  FaVideo,
  FaTimes
} from 'react-icons/fa';

interface Incident {
  id: string;
  camera_id: string | null;
  threat_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  frame_url: string;
  ai_analysis: Record<string, string>;
  confidence: number;
  notified: boolean;
  detected_at: string;
  cameras?: { name: string; location: string };
}

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  const fetchIncidents = async (p: number, severity?: string) => {
    setLoading(true);
    try {
      let url = `/api/incidents?page=${p}&limit=15`;
      if (severity) url += `&severity=${severity}`;
      
      const res = await fetch(url);
      const data = await res.json();
      
      setIncidents(data.incidents || []);
      setTotalPages(data.total_pages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      console.error('Failed to fetch incidents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents(page, severityFilter);
  }, [page, severityFilter]);

  const severityColor = (s: string) => {
    const map: Record<string, string> = {
      low: 'var(--severity-low)',
      medium: 'var(--severity-medium)',
      high: 'var(--severity-high)',
      critical: 'var(--severity-critical)',
    };
    return map[s] || 'var(--text-tertiary)';
  };

  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) + 
      ' at ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
    <div id="incidents-page">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>Incidents</h1>
            <p>{total} threat events detected and logged</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <button 
          className={`filter-chip ${severityFilter === '' ? 'active' : ''}`}
          onClick={() => { setSeverityFilter(''); setPage(1); }}
          id="filter-all"
        >
          All
        </button>
        {['critical', 'high', 'medium', 'low'].map(s => (
          <button
            key={s}
            className={`filter-chip ${severityFilter === s ? 'active' : ''}`}
            onClick={() => { setSeverityFilter(s); setPage(1); }}
            id={`filter-${s}`}
          >
            <span style={{ 
              width: '6px', height: '6px', borderRadius: '50%', 
              background: severityColor(s), display: 'inline-block' 
            }} />
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Incidents Table */}
      <div className="table-container">
        {loading ? (
          <div style={{ padding: '20px' }}>
            {[1,2,3,4,5].map(i => (
              <div key={i} className="skeleton" style={{ height: '56px', marginBottom: '8px' }}></div>
            ))}
          </div>
        ) : incidents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FaShieldAlt /></div>
            <h3>No Incidents Found</h3>
            <p>
              {severityFilter 
                ? `No ${severityFilter} severity incidents detected.` 
                : 'No incidents have been detected yet. Start monitoring to begin threat detection.'}
            </p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Threat Type</th>
                <th>Severity</th>
                <th>Camera</th>
                <th>Confidence</th>
                <th>Notified</th>
                <th>Detected</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((incident) => (
                <tr key={incident.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FaExclamationTriangle style={{ color: severityColor(incident.severity), fontSize: '12px' }} />
                      {incident.threat_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${incident.severity}`}>
                      {incident.severity}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FaVideo style={{ color: 'var(--text-muted)', fontSize: '10px' }} />
                      {incident.cameras?.name || 'Unknown'}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className="confidence-bar" style={{ width: '60px' }}>
                        <div 
                          className="confidence-bar-fill" 
                          style={{ 
                            width: `${incident.confidence * 100}%`,
                            background: severityColor(incident.severity),
                          }} 
                        />
                      </div>
                      <span className="text-mono" style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                        {(incident.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </td>
                  <td>
                    {incident.notified ? (
                      <span style={{ color: 'var(--status-active)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <FaEnvelope /> Sent
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>—</span>
                    )}
                  </td>
                  <td className="text-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {timeAgo(incident.detected_at)}
                  </td>
                  <td>
                    <button 
                      className="btn btn-ghost btn-icon"
                      onClick={() => setSelectedIncident(incident)}
                      title="View details"
                      id={`btn-view-incident-${incident.id}`}
                    >
                      <FaSearch style={{ fontSize: '12px' }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ 
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px',
            padding: '16px', borderTop: '1px solid var(--border-primary)'
          }}>
            <button 
              className="btn btn-ghost btn-sm" 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              id="btn-prev-page"
            >
              <FaChevronLeft /> Previous
            </button>
            <span className="text-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Page {page} of {totalPages}
            </span>
            <button 
              className="btn btn-ghost btn-sm" 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              id="btn-next-page"
            >
              Next <FaChevronRight />
            </button>
          </div>
        )}
      </div>

      {/* Incident Detail Modal */}
      {selectedIncident && (
        <div className="modal-overlay" onClick={() => setSelectedIncident(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FaExclamationTriangle style={{ color: severityColor(selectedIncident.severity) }} />
                Incident Detail
              </h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedIncident(null)} id="btn-close-modal">
                <FaTimes />
              </button>
            </div>
            <div className="modal-body">
              {/* Frame Image */}
              {selectedIncident.frame_url && (
                <div style={{ marginBottom: '20px' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={selectedIncident.frame_url} 
                    alt="Incident frame" 
                    className="incident-frame"
                    style={{ width: '100%', borderColor: severityColor(selectedIncident.severity) }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
              )}
              
              <div className="incident-detail-grid">
                <div>
                  <span className="form-label">Threat Type</span>
                  <p style={{ fontWeight: 600, fontSize: '14px', marginTop: '4px' }}>
                    {selectedIncident.threat_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </p>
                </div>
                <div>
                  <span className="form-label">Severity</span>
                  <p style={{ marginTop: '4px' }}>
                    <span className={`badge badge-${selectedIncident.severity}`}>
                      {selectedIncident.severity}
                    </span>
                  </p>
                </div>
                <div>
                  <span className="form-label">Camera</span>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', marginTop: '4px' }}>
                    <FaVideo style={{ color: 'var(--text-muted)', fontSize: '12px' }} />
                    {selectedIncident.cameras?.name || 'Unknown'}
                  </p>
                </div>
                <div>
                  <span className="form-label">Confidence</span>
                  <p className="text-mono" style={{ fontSize: '14px', marginTop: '4px', color: severityColor(selectedIncident.severity) }}>
                    {(selectedIncident.confidence * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <span className="form-label">Detected At</span>
                  <p style={{ fontSize: '13px', marginTop: '4px' }}>
                    {formatDateTime(selectedIncident.detected_at)}
                  </p>
                </div>
                <div>
                  <span className="form-label">Alerts Sent</span>
                  <p style={{ fontSize: '14px', marginTop: '4px' }}>
                    {selectedIncident.notified ? (
                      <span style={{ color: 'var(--status-active)' }}>✓ Notified</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Not sent</span>
                    )}
                  </p>
                </div>
              </div>
              
              <div style={{ marginTop: '8px' }}>
                <span className="form-label">AI Analysis</span>
                <p style={{ 
                  fontSize: '13px', lineHeight: '1.7', marginTop: '8px', 
                  padding: '14px', background: 'var(--bg-primary)', 
                  borderRadius: 'var(--radius-md)', border: '1px solid var(--border-primary)',
                  color: 'var(--text-secondary)'
                }}>
                  {selectedIncident.description}
                </p>
              </div>

              {selectedIncident.ai_analysis?.details && (
                <div style={{ marginTop: '16px' }}>
                  <span className="form-label">Additional Details</span>
                  <p style={{ 
                    fontSize: '12px', lineHeight: '1.6', marginTop: '8px',
                    color: 'var(--text-tertiary)'
                  }}>
                    {selectedIncident.ai_analysis.details}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
