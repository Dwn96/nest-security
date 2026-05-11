import React, { useState, useEffect } from 'react';
import { api } from '../api/axios';
import { User as UserIcon, ShieldAlert, ShieldCheck, Loader, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

interface UserProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isTwoFactorAuthenticationEnabled: boolean;
}

export const Profile: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // 2FA State
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [twoFaLoading, setTwoFaLoading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get<UserProfile>('/users/profile');
      setProfile(data);
      setFirstName(data.firstName || '');
      setLastName(data.lastName || '');
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load profile.' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const { data } = await api.patch<UserProfile>('/users/profile', { firstName, lastName });
      setProfile(data);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate2FA = async () => {
    setTwoFaLoading(true);
    setMessage({ type: '', text: '' });
    try {
      const response = await api.post('/auth/2fa/generate', {}, { responseType: 'blob' });
      const imageUrl = URL.createObjectURL(response.data);
      setQrCodeUrl(imageUrl);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to generate 2FA QR code.' });
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await api.post('/auth/2fa/turn-on', { twoFactorAuthenticationCode: twoFaCode });
      setMessage({ type: 'success', text: 'Two-Factor Authentication enabled successfully!' });
      setQrCodeUrl(null);
      fetchProfile(); // Refresh profile to get updated 2FA status
    } catch (error: any) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Invalid code. Try again.' });
    } finally {
      setTwoFaLoading(false);
    }
  };

  if (loading) {
    return <div className="container"><Loader className="spin" /> Loading...</div>;
  }

  return (
    <div className="container">
      <div className="top-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/dashboard" className="btn btn-secondary" style={{ width: 'auto', padding: '0.5rem' }}>
            <ArrowLeft size={20} />
          </Link>
          <h2>Profile Settings</h2>
        </div>
      </div>

      {message.text && (
        <div className="glass-panel" style={{ marginBottom: '2rem', padding: '1rem', borderLeft: `4px solid var(--${message.type === 'error' ? 'danger' : 'success'})` }}>
          {message.text}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
        {/* Profile Form */}
        <div className="glass-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <UserIcon color="var(--primary)" />
            <h3>Personal Information</h3>
          </div>
          
          <form onSubmit={handleUpdateProfile}>
            <div className="input-group">
              <label>Email Address</label>
              <input type="text" className="input-field" value={profile?.email} disabled style={{ opacity: 0.7 }} />
            </div>
            <div className="input-group">
              <label>First Name</label>
              <input type="text" className="input-field" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Jane" />
            </div>
            <div className="input-group">
              <label>Last Name</label>
              <input type="text" className="input-field" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" />
            </div>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? <Loader className="spin" size={18} /> : null} Save Changes
            </button>
          </form>
        </div>

        {/* Security Settings (2FA) */}
        <div className="glass-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <ShieldAlert color="var(--primary)" />
            <h3>Security</h3>
          </div>

          <div style={{ padding: '1.5rem', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <div>
                <h4 style={{ margin: 0 }}>Two-Factor Authentication</h4>
                <p style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>Add an extra layer of security to your account.</p>
              </div>
              {profile?.isTwoFactorAuthenticationEnabled ? (
                <ShieldCheck color="var(--success)" size={32} />
              ) : (
                <ShieldAlert color="var(--text-muted)" size={32} />
              )}
            </div>

            {profile?.isTwoFactorAuthenticationEnabled ? (
              <div style={{ color: 'var(--success)', fontWeight: 500, fontSize: '0.875rem' }}>
                ✓ 2FA is currently enabled on your account.
              </div>
            ) : qrCodeUrl ? (
              <form onSubmit={handleEnable2FA}>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem', background: 'white', padding: '1rem', borderRadius: '8px', display: 'inline-block' }}>
                  <img src={qrCodeUrl} alt="2FA QR Code" width="150" height="150" />
                </div>
                <p style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>Scan the QR code with Google Authenticator or Authy, then enter the code below.</p>
                <div className="input-group">
                  <input type="text" className="input-field" value={twoFaCode} onChange={(e) => setTwoFaCode(e.target.value)} placeholder="000000" maxLength={6} required />
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button type="submit" className="btn" disabled={twoFaLoading}>
                    {twoFaLoading ? <Loader className="spin" size={18} /> : null} Verify & Enable
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setQrCodeUrl(null)}>Cancel</button>
                </div>
              </form>
            ) : (
              <button className="btn" onClick={handleGenerate2FA} disabled={twoFaLoading}>
                {twoFaLoading ? <Loader className="spin" size={18} /> : null} Setup 2FA
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
