'use client';

import { useState, useEffect } from 'react';
import {
  FaUserFriends,
  FaPlus,
  FaTimes,
  FaTrash,
  FaEdit,
  FaEnvelope,
  FaPhone,
  FaUserShield,
  FaVideo,
  FaCheck
} from 'react-icons/fa';

interface Camera {
  id: string;
  name: string;
}

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'admin' | 'security' | 'observer';
  created_at: string;
  camera_contacts?: { camera_id: string; cameras: { name: string } }[];
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRole, setFormRole] = useState<string>('observer');
  const [formCameraIds, setFormCameraIds] = useState<string[]>([]);

  const fetchData = async () => {
    try {
      const [conRes, camRes] = await Promise.all([
        fetch('/api/contacts'),
        fetch('/api/cameras'),
      ]);
      const conData = await conRes.json();
      const camData = await camRes.json();
      setContacts(conData.contacts || []);
      setCameras(camData.cameras || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const openCreateModal = () => {
    setEditingContact(null);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormRole('observer');
    setFormCameraIds([]);
    setShowModal(true);
  };

  const openEditModal = (contact: Contact) => {
    setEditingContact(contact);
    setFormName(contact.name);
    setFormEmail(contact.email);
    setFormPhone(contact.phone || '');
    setFormRole(contact.role);
    setFormCameraIds(contact.camera_contacts?.map(cc => cc.camera_id) || []);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formName || !formEmail) {
      showToast('error', 'Name and email are required.');
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name: formName,
        email: formEmail,
        phone: formPhone || null,
        role: formRole,
        camera_ids: formCameraIds,
      };

      if (editingContact) {
        body.id = editingContact.id;
        await fetch('/api/contacts', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        showToast('success', 'Contact updated successfully.');
      } else {
        await fetch('/api/contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        showToast('success', 'Contact created successfully.');
      }

      setShowModal(false);
      fetchData();
    } catch {
      showToast('error', 'Failed to save contact.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;
    
    try {
      await fetch(`/api/contacts?id=${id}`, { method: 'DELETE' });
      showToast('success', 'Contact deleted.');
      fetchData();
    } catch {
      showToast('error', 'Failed to delete contact.');
    }
  };

  const toggleCameraId = (cameraId: string) => {
    setFormCameraIds(prev =>
      prev.includes(cameraId)
        ? prev.filter(id => id !== cameraId)
        : [...prev, cameraId]
    );
  };

  const roleColors: Record<string, string> = {
    admin: 'var(--severity-high)',
    security: 'var(--accent-amber)',
    observer: 'var(--accent-violet)',
  };

  return (
    <div id="contacts-page">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>Contacts</h1>
            <p>Manage alert notification recipients</p>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal} id="btn-add-contact">
            <FaPlus /> Add Contact
          </button>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div style={{ padding: '20px' }}>
            {[1,2,3].map(i => (
              <div key={i} className="skeleton" style={{ height: '56px', marginBottom: '8px' }}></div>
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FaUserFriends /></div>
            <h3>No Contacts</h3>
            <p>Add contacts to receive automated email alerts when threats are detected.</p>
            <button className="btn btn-primary" onClick={openCreateModal} style={{ marginTop: '16px' }}>
              <FaPlus /> Add First Contact
            </button>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Assigned Cameras</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ 
                        width: '32px', height: '32px', borderRadius: 'var(--radius-full)',
                        background: `${roleColors[contact.role]}15`, 
                        color: roleColors[contact.role],
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '12px', fontWeight: 700,
                        border: `1px solid ${roleColors[contact.role]}30`,
                      }}>
                        {contact.name.charAt(0).toUpperCase()}
                      </div>
                      {contact.name}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FaEnvelope style={{ color: 'var(--text-muted)', fontSize: '10px' }} />
                      {contact.email}
                    </div>
                  </td>
                  <td>
                    {contact.phone ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <FaPhone style={{ color: 'var(--text-muted)', fontSize: '10px' }} />
                        {contact.phone}
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-role" style={{ 
                      background: `${roleColors[contact.role]}10`,
                      color: roleColors[contact.role],
                      borderColor: `${roleColors[contact.role]}25`,
                    }}>
                      <FaUserShield style={{ fontSize: '8px' }} />
                      {contact.role}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {contact.camera_contacts && contact.camera_contacts.length > 0 ? (
                        contact.camera_contacts.map((cc, idx) => (
                          <span key={idx} style={{ 
                            fontSize: '11px', padding: '2px 8px', 
                            background: 'rgba(56, 189, 248, 0.08)', 
                            borderRadius: 'var(--radius-full)', 
                            color: 'var(--accent-blue)',
                            border: '1px solid rgba(56, 189, 248, 0.15)',
                          }}>
                            <FaVideo style={{ fontSize: '8px', marginRight: '4px' }} />
                            {cc.cameras?.name || 'Unknown'}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>All cameras</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button 
                        className="btn btn-ghost btn-icon" 
                        onClick={() => openEditModal(contact)}
                        title="Edit"
                        id={`btn-edit-contact-${contact.id}`}
                      >
                        <FaEdit style={{ fontSize: '12px' }} />
                      </button>
                      <button 
                        className="btn btn-ghost btn-icon" 
                        onClick={() => handleDelete(contact.id)}
                        title="Delete"
                        style={{ color: 'var(--severity-high)' }}
                        id={`btn-delete-contact-${contact.id}`}
                      >
                        <FaTrash style={{ fontSize: '12px' }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create/Edit Contact Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingContact ? 'Edit Contact' : 'Add Contact'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)} id="btn-close-contact-modal">
                <FaTimes />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="John Doe"
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  id="input-contact-name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  className="form-input"
                  type="email"
                  placeholder="john@example.com"
                  value={formEmail}
                  onChange={e => setFormEmail(e.target.value)}
                  id="input-contact-email"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  className="form-input"
                  type="tel"
                  placeholder="+1 234 567 890"
                  value={formPhone}
                  onChange={e => setFormPhone(e.target.value)}
                  id="input-contact-phone"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select 
                  className="form-select" 
                  value={formRole} 
                  onChange={e => setFormRole(e.target.value)}
                  id="select-contact-role"
                >
                  <option value="observer">Observer</option>
                  <option value="security">Security</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              {cameras.length > 0 && (
                <div className="form-group">
                  <label className="form-label">Assigned Cameras</label>
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Select cameras this contact should receive alerts for. If none selected, they&apos;ll receive alerts for all cameras.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {cameras.map(camera => (
                      <label
                        key={camera.id}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '10px',
                          padding: '10px 14px', cursor: 'pointer',
                          background: formCameraIds.includes(camera.id) ? 'rgba(56, 189, 248, 0.06)' : 'var(--bg-primary)',
                          border: `1px solid ${formCameraIds.includes(camera.id) ? 'rgba(56, 189, 248, 0.25)' : 'var(--border-primary)'}`,
                          borderRadius: 'var(--radius-md)',
                          transition: 'all var(--transition-fast)',
                        }}
                      >
                        <div style={{
                          width: '18px', height: '18px', borderRadius: '4px',
                          border: `2px solid ${formCameraIds.includes(camera.id) ? 'var(--accent-blue)' : 'var(--border-secondary)'}`,
                          background: formCameraIds.includes(camera.id) ? 'var(--accent-blue)' : 'transparent',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'all var(--transition-fast)',
                        }}>
                          {formCameraIds.includes(camera.id) && (
                            <FaCheck style={{ fontSize: '10px', color: 'var(--bg-primary)' }} />
                          )}
                        </div>
                        <input
                          type="checkbox"
                          checked={formCameraIds.includes(camera.id)}
                          onChange={() => toggleCameraId(camera.id)}
                          style={{ display: 'none' }}
                        />
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 600 }}>{camera.name}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving} id="btn-save-contact">
                {saving ? <span className="spinner"></span> : null}
                {editingContact ? 'Update Contact' : 'Add Contact'}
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
