import React, { useState } from 'react';
import { api } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { ShieldCheck, Loader } from 'lucide-react';

export const TwoFactorVerify: React.FC = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setToken, tempToken, setRequires2fa } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Temporarily set the tempToken as the authorization header for this request
      const { data } = await api.post('/auth/2fa/authenticate', 
        { twoFactorAuthenticationCode: code },
        { headers: { Authorization: `Bearer ${tempToken}` } }
      );
      
      setToken(data.accessToken);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid authentication code.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setRequires2fa(false);
  };

  return (
    <div className="glass-panel auth-card">
      <h2>Two-Factor Authentication</h2>
      <p style={{ marginBottom: '2rem' }}>Enter the code from your authenticator app.</p>

      {error && <div className="error-text" style={{ marginBottom: '1rem' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="code">Authentication Code</label>
          <input
            id="code"
            type="text"
            className="input-field"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="000000"
            maxLength={6}
            style={{ letterSpacing: '0.25rem', textAlign: 'center', fontSize: '1.25rem' }}
          />
        </div>

        <button type="submit" className="btn" disabled={loading} style={{ marginTop: '1rem' }}>
          {loading ? <Loader className="spin" size={20} /> : <ShieldCheck size={20} />}
          Verify
        </button>
      </form>

      <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem' }}>
        <button 
          onClick={handleCancel} 
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
        >
          Cancel and return to login
        </button>
      </div>
    </div>
  );
};
