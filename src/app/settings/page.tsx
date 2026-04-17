'use client';

import { useState, useEffect } from 'react';
import {
  FaVideo,
  FaPlus,
  FaTimes,
  FaTrash,
  FaEdit,
  FaCheck,
  FaMapMarkerAlt,
  FaBrain,
  FaBell,
  FaDatabase
} from 'react-icons/fa';

interface Camera {
  id: string;
  name: string;
  location: string;
  status: 'active' | 'inactive' | 'error';
  created_at: string;
  updated_at: string;
}

export default function SettingsPage() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [editingCamera, setEditingCamera] = useState<Camera | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);

  // Camera form
  const [camName, setCamName] = useState('');
  const [camLocation, setCamLocation] = useState('');
  const [camStatus, setCamStatus] = useState<string>('inactive');

  // Settings state (local-only config)
  const [analysisInterval, setAnalysisInterval] = useState(4000);
  const [minConfidence, setMinConfidence] = useState(0.6);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [autoAnalyze, setAutoAnalyze] = useState(false);

  const fetchCameras = async () => {
    try {
      const res = await fetch('/api/cameras');
      const data = await res.json();
      setCameras(data.cameras || []);
    } catch (err) {
      console.error('Failed to fetch cameras:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCameras(); }, []);

  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const openCreateCameraModal = () => {
    setEditingCamera(null);
    setCamName('');
    setCamLocation('');
    setCamStatus('inactive');
    setShowCameraModal(true);
  };

  const openEditCameraModal = (camera: Camera) => {
    setEditingCamera(camera);
    setCamName(camera.name);
    setCamLocation(camera.location);
    setCamStatus(camera.status);
    setShowCameraModal(true);
  };

  const handleSaveCamera = async () => {
    if (!camName) {
      showToast('error', 'Camera name is required.');
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name: camName,
        location: camLocation || 'Unknown',
      };

      if (editingCamera) {
        body.id = editingCamera.id;
        body.status = camStatus;
        await fetch('/api/cameras', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        showToast('success', 'Camera updated.');
      } else {
        await fetch('/api/cameras', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        showToast('success', 'Camera added.');
      }

      setShowCameraModal(false);
      fetchCameras();
    } catch {
      showToast('error', 'Failed to save camera.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCamera = async (id: string) => {
    if (!confirm('Delete this camera? This will also remove its incident associations.')) return;

    try {
      await fetch(`/api/cameras?id=${id}`, { method: 'DELETE' });
      showToast('success', 'Camera deleted.');
      fetchCameras();
    } catch {
      showToast('error', 'Failed to delete camera.');
    }
  };

  const statusColors: Record<string, string> = {
    active: 'var(--status-active)',
    inactive: 'var(--status-inactive)',
    error: 'var(--status-error)',
  };

  return (
    <div id="settings-page">
      <div className="page-header">
        <h1>Settings</h1>
        <p>Configure cameras, analysis parameters, and notification preferences</p>
      </div>

      {/* Camera Management */}
      <div className="settings-section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border-primary)' }}>
          <h2 style={{ margin: 0, padding: 0, border: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FaVideo style={{ color: 'var(--accent-blue)' }} /> Camera Management
          </h2>
          <button className="btn btn-primary btn-sm" onClick={openCreateCameraModal} id="btn-add-camera">
            <FaPlus /> Add Camera
          </button>
        </div>

        {loading ? (
          <div>
            {[1,2,3].map(i => (
              <div key={i} className="skeleton" style={{ height: '64px', marginBottom: '8px' }}></div>
            ))}
          </div>
        ) : cameras.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '32px', color: 'var(--text-muted)', marginBottom: '12px', opacity: 0.4 }}><FaVideo /></div>
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>No Cameras Registered</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginBottom: '16px' }}>Add a camera to start monitoring.</p>
            <button className="btn btn-primary" onClick={openCreateCameraModal}>
              <FaPlus /> Add Camera
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {cameras.map(camera => (
              <div key={camera.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: 'var(--radius-md)',
                    background: `${statusColors[camera.status]}10`,
                    border: `1px solid ${statusColors[camera.status]}25`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: statusColors[camera.status], fontSize: '14px',
                  }}>
                    <FaVideo />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)', marginBottom: '2px' }}>
                      {camera.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <FaMapMarkerAlt style={{ fontSize: '9px' }} /> {camera.location}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className={`badge badge-${camera.status}`}>
                    {camera.status}
                  </span>
                  <button 
                    className="btn btn-ghost btn-icon"
                    onClick={() => openEditCameraModal(camera)}
                    title="Edit"
                    id={`btn-edit-camera-${camera.id}`}
                  >
                    <FaEdit style={{ fontSize: '12px' }} />
                  </button>
                  <button 
                    className="btn btn-ghost btn-icon"
                    onClick={() => handleDeleteCamera(camera.id)}
                    title="Delete"
                    style={{ color: 'var(--severity-high)' }}
                    id={`btn-delete-camera-${camera.id}`}
                  >
                    <FaTrash style={{ fontSize: '12px' }} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Analysis Settings */}
      <div className="settings-section">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FaBrain style={{ color: 'var(--accent-violet)' }} /> AI Analysis
        </h2>

        <div className="settings-row">
          <div className="settings-row-info">
            <h4>Analysis Interval</h4>
            <p>Time between each frame analysis (in seconds)</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              className="form-input"
              type="number"
              min={1}
              max={30}
              value={analysisInterval / 1000}
              onChange={e => setAnalysisInterval(Number(e.target.value) * 1000)}
              style={{ width: '80px', textAlign: 'center' }}
              id="input-analysis-interval"
            />
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>seconds</span>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-info">
            <h4>Minimum Confidence Threshold</h4>
            <p>Only log threats above this confidence level</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              className="form-input"
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={minConfidence}
              onChange={e => setMinConfidence(Number(e.target.value))}
              style={{ width: '80px', textAlign: 'center' }}
              id="input-min-confidence"
            />
            <span className="text-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              ({(minConfidence * 100).toFixed(0)}%)
            </span>
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-info">
            <h4>Auto-Analyze on Stream</h4>
            <p>Automatically begin AI analysis when camera stream starts</p>
          </div>
          <div
            className={`toggle ${autoAnalyze ? 'active' : ''}`}
            onClick={() => setAutoAnalyze(!autoAnalyze)}
            id="toggle-auto-analyze"
          ></div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="settings-section">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FaBell style={{ color: 'var(--accent-amber)' }} /> Notifications
        </h2>

        <div className="settings-row">
          <div className="settings-row-info">
            <h4>Email Alerts</h4>
            <p>Send email notifications to assigned contacts when threats are detected</p>
          </div>
          <div
            className={`toggle ${emailAlerts ? 'active' : ''}`}
            onClick={() => setEmailAlerts(!emailAlerts)}
            id="toggle-email-alerts"
          ></div>
        </div>

        <div className="settings-row">
          <div className="settings-row-info">
            <h4>Sound Alerts</h4>
            <p>Play an audible alarm when high/critical threats are detected</p>
          </div>
          <div
            className={`toggle ${soundAlerts ? 'active' : ''}`}
            onClick={() => setSoundAlerts(!soundAlerts)}
            id="toggle-sound-alerts"
          ></div>
        </div>
      </div>

      {/* System Info */}
      <div className="settings-section">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FaDatabase style={{ color: 'var(--accent-cyan)' }} /> System
        </h2>
        
        <div className="card" style={{ padding: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <div>
              <span className="form-label">Version</span>
              <p className="text-mono" style={{ marginTop: '4px', fontSize: '13px' }}>0.1.0</p>
            </div>
            <div>
              <span className="form-label">AI Model</span>
              <p className="text-mono" style={{ marginTop: '4px', fontSize: '13px' }}>Gemini 2.5 Flash</p>
            </div>
            <div>
              <span className="form-label">Database</span>
              <p className="text-mono" style={{ marginTop: '4px', fontSize: '13px' }}>Supabase (PostgreSQL)</p>
            </div>
            <div>
              <span className="form-label">Total Cameras</span>
              <p className="text-mono" style={{ marginTop: '4px', fontSize: '13px' }}>{cameras.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Camera Modal */}
      {showCameraModal && (
        <div className="modal-overlay" onClick={() => setShowCameraModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingCamera ? 'Edit Camera' : 'Add Camera'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCameraModal(false)} id="btn-close-camera-modal">
                <FaTimes />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Camera Name *</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Main Entrance"
                  value={camName}
                  onChange={e => setCamName(e.target.value)}
                  id="input-camera-name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Building A - Front Door"
                  value={camLocation}
                  onChange={e => setCamLocation(e.target.value)}
                  id="input-camera-location"
                />
              </div>
              {editingCamera && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={camStatus}
                    onChange={e => setCamStatus(e.target.value)}
                    id="select-camera-status"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="error">Error</option>
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCameraModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveCamera} disabled={saving} id="btn-save-camera">
                {saving ? <span className="spinner"></span> : null}
                {editingCamera ? 'Update Camera' : 'Add Camera'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>
            {toast.type === 'success' ? <FaCheck /> : <FaTimes />}
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
