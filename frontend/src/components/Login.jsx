import React, { useState } from 'react';
import { MessageSquare, ArrowRight } from 'lucide-react';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError('Username cannot be empty');
      return;
    }
    if (trimmed.length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }
    if (trimmed.length > 15) {
      setError('Username cannot exceed 15 characters');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      setError('Only letters, numbers, and underscores are allowed');
      return;
    }
    setError('');
    onLogin(trimmed);
  };

  return (
    <div className="glass-panel login-container animate-fade-in-up">
      <div className="logo-glow">
        <MessageSquare size={48} className="text-indigo-400" style={{ stroke: 'url(#indigo-grad)' }} />
        {/* Inline SVG definitions for gradient strokes */}
        <svg width="0" height="0">
          <linearGradient id="indigo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </svg>
      </div>
      <h1 className="login-title">AuraChat</h1>
      <p className="login-subtitle">Enter your alias to join the global chat room</p>

      <form onSubmit={handleSubmit} style={{ width: '100%' }}>
        <div className="form-group">
          <label className="form-label" htmlFor="username">Alias / Username</label>
          <input
            id="username"
            type="text"
            className="form-input"
            placeholder="e.g. Satoshi_99"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError('');
            }}
            autoComplete="off"
            autoFocus
          />
          {error && (
            <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '0.5rem', fontWeight: 500 }} className="animate-fade-in">
              {error}
            </p>
          )}
        </div>

        <button type="submit" className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <span>Join Room</span>
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
}
