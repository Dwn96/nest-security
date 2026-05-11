import React, { useState } from 'react';
import { api } from '../api/axios';
import { UserPlus, Loader, CheckCircle } from 'lucide-react';

interface RegisterFormProps {
  onToggleForm: () => void;
}

export const RegisterForm: React.FC<RegisterFormProps> = ({ onToggleForm }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await api.post('/auth/register', { email, password });
      setSuccess('Registration successful! Please check your email inbox to confirm your email before logging in.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="glass-panel auth-card" style={{ textAlign: 'center' }}>
        <CheckCircle size={48} color="var(--success)" style={{ margin: '0 auto 1rem auto', display: 'block' }} />
        <h2>Check Your Email</h2>
        <p style={{ marginBottom: '2rem', color: 'var(--text-main)' }}>{success}</p>
        <button className="btn" onClick={onToggleForm}>
          Return to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="glass-panel auth-card">
      <h2>Create Account</h2>
      <p style={{ marginBottom: '2rem' }}>Create an account</p>

      {error && <div className="error-text" style={{ marginBottom: '1rem' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            type="email"
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="name@example.com"
          />
        </div>

        <div className="input-group">
          <label htmlFor="reg-password">Password</label>
          <input
            id="reg-password"
            type="password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </div>

        <div className="input-group">
          <label htmlFor="confirm-password">Confirm Password</label>
          <input
            id="confirm-password"
            type="password"
            className="input-field"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </div>

        <button type="submit" className="btn" disabled={loading} style={{ marginTop: '1rem' }}>
          {loading ? <Loader className="spin" size={20} /> : <UserPlus size={20} />}
          Sign Up
        </button>
      </form>

      <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem' }}>
        <span style={{ color: 'var(--text-muted)' }}>Already have an account? </span>
        <button 
          onClick={onToggleForm} 
          style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 500 }}
        >
          Sign In
        </button>
      </div>
    </div>
  );
};
