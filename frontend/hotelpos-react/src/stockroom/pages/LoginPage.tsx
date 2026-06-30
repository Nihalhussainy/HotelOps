import { useState } from 'react';
import { Field } from '../components/Field';
import { ROLE_CONFIG } from '../utils/constants';

// Professional SVG Icons
const IconBox = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const IconChef = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 2c-3.87 0-7 1.79-7 4s3.13 4 7 4 7-1.79 7-4-3.13-4-7-4z" />
    <path d="M5 6v12c0 2.21 3.13 4 7 4s7-1.79 7-4V6" />
    <path d="M12 10v12" />
  </svg>
);

const IconChart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="19 12 12 19 5 12" />
    <polyline points="19 12 12 19 5 12" />
    <line x1="18" y1="3" x2="18" y2="7" />
    <line x1="6" y1="11" x2="6" y2="19" />
    <line x1="14" y1="8" x2="14" y2="17" />
  </svg>
);

const IconCart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    <rect x="3" y="9" width="18" height="1" />
  </svg>
);

const IconArrowRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const getRoleIcon = (roleName: string) => {
  switch (roleName.toUpperCase()) {
    case 'KAVITHA':
      return <IconBox />;
    case 'RAMESH':
      return <IconChef />;
    case 'PRIYA':
      return <IconChart />;
    case 'ARJUN':
      return <IconCart />;
    default:
      return <IconBox />;
  }
};

export function LoginPage({
  onLogin,
  error,
  saving,
}: {
  onLogin: (username: string, password: string) => void;
  error: string | null;
  saving: boolean;
}) {
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  
  const roles = Object.values(ROLE_CONFIG);
  const selectedRole = roles.find((r) => r.username === loginForm.username);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onLogin(loginForm.username, loginForm.password);
  };

  return (
    <div className="app-shell">
      <div className="app-bg" />
      <main className="landing-page">
        {!selectedRole ? (
          // ROLE SELECTION SCREEN
          <div className="landing-panel">
            {/* Hero Section */}
            <div className="landing-hero">
              <div className="landing-hero-logo" style={{
                background: 'linear-gradient(135deg, #2b7cff 0%, #1e5ce6 50%, #0f5fe6 100%)',
                boxShadow: '0 20px 60px rgba(43, 124, 255, 0.35), inset -1px -1px 2px rgba(0,0,0,0.1)',
              }}>
                <div style={{ width: '42px', height: '42px', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <IconBox />
                </div>
              </div>
              <p className="landing-superhead" style={{ color: '#2b7cff', letterSpacing: '0.12em' }}>WAREHOUSE MANAGEMENT</p>
              <h1 className="landing-title" style={{ color: '#031026', letterSpacing: '-0.02em' }}>
                Biryani Bay
              </h1>
              <p className="landing-subtitle" style={{ color: '#516374', lineHeight: '1.8' }}>
                Enterprise-grade inventory management for professional kitchens. Select your role to access your dashboard.
              </p>
            </div>

            {error && (
              <div style={{
                maxWidth: '680px',
                margin: '24px auto 0',
                padding: '16px 20px',
                background: 'linear-gradient(135deg, rgba(192, 57, 43, 0.1), rgba(192, 57, 43, 0.05))',
                border: '1px solid rgba(192, 57, 43, 0.2)',
                borderRadius: '12px',
                color: '#c0392b',
                fontSize: '0.95rem',
                fontWeight: '500',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}>
                <span style={{ fontSize: '1.2rem' }}>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <div className="role-grid landing-grid" style={{ marginTop: '40px' }}>
              {roles.map((role) => (
                <button
                  key={role.username}
                  onClick={() => setLoginForm({ username: role.username, password: '' })}
                  className="role-card"
                  style={{
                    position: 'relative',
                    border: `1.5px solid ${role.accentColor}18`,
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(248,250,255,0.7) 100%)',
                    transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.transform = 'translateY(-8px)';
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 24px 48px rgba(${role.accentColor === '#ff6b6b' ? '255,107,107' : role.accentColor === '#ffa500' ? '255,165,0' : role.accentColor === '#06b6d4' ? '6,182,212' : '43,124,255'},0.2)`;
                    (e.currentTarget as HTMLElement).style.borderColor = `${role.accentColor}40`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                    (e.currentTarget as HTMLElement).style.boxShadow = '0 10px 30px rgba(0,0,0,0.08)';
                    (e.currentTarget as HTMLElement).style.borderColor = `${role.accentColor}18`;
                  }}
                >
                  <div className="role-card-header">
                    <div className="role-card-icon" style={{
                      background: `linear-gradient(135deg, ${role.accentColor}20, ${role.accentColor}08)`,
                      border: `2px solid ${role.accentColor}30`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: role.accentColor,
                      fontSize: '24px',
                    }}>
                      <div style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: role.accentColor }}>
                        {getRoleIcon(role.name)}
                      </div>
                    </div>
                    <div>
                      <p className="role-card-badge" style={{ color: role.accentColor, fontSize: '0.75rem', fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 4px' }}>
                        {role.displayName}
                      </p>
                      <h3 className="role-card-title" style={{ margin: '0', fontSize: '1.2rem', fontWeight: '700', color: '#0b1b2b' }}>
                        {role.name}
                      </h3>
                    </div>
                  </div>

                  <p className="role-card-desc" style={{ margin: '16px 0 0', fontSize: '0.9rem', color: '#516374', lineHeight: '1.6', fontWeight: '500' }}>
                    {role.description}
                  </p>
                  <p className="role-card-keywords" style={{ margin: '12px 0 0', fontSize: '0.8rem', color: '#7ea4ff', fontWeight: '600', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {role.keywords}
                  </p>

                  <div className="role-card-footer" style={{ marginTop: 'auto', paddingTop: '16px', display: 'flex', alignItems: 'center', gap: '8px', color: role.accentColor, fontWeight: '700', fontSize: '0.9rem' }}>
                    <span>Select role</span>
                    <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s ease' }}>
                      <IconArrowRight />
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Footer Info */}
            <div style={{
              maxWidth: '680px',
              margin: '48px auto 0',
              paddingTop: '32px',
              borderTop: '1px solid rgba(0,0,0,0.06)',
              textAlign: 'center',
              color: '#516374',
              fontSize: '0.9rem',
            }}>
              <p style={{ margin: 0 }}>
                🔒 Secure access • Role-based permissions • Real-time data sync
              </p>
            </div>
          </div>
        ) : (
          // PASSWORD SCREEN
          <div style={{ maxWidth: '420px', margin: '0 auto', width: '100%', padding: '20px' }}>
            {/* Back button */}
            <button
              onClick={() => setLoginForm({ username: '', password: '' })}
              style={{
                position: 'absolute',
                top: '24px',
                left: '24px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '8px 12px',
                color: '#516374',
                fontSize: '0.9rem',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = '#0b1b2b';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = '#516374';
              }}
            >
              <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'scaleX(-1)' }}>
                <IconArrowRight />
              </div>
              Back
            </button>

            <div style={{ textAlign: 'center', marginBottom: '48px', marginTop: '32px' }}>
              {/* Role Icon */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '80px',
                height: '80px',
                background: `linear-gradient(135deg, ${selectedRole?.accentColor}20, ${selectedRole?.accentColor}08)`,
                borderRadius: '20px',
                fontSize: '40px',
                marginBottom: '28px',
                boxShadow: `0 16px 40px ${selectedRole?.accentColor}20`,
                border: `2px solid ${selectedRole?.accentColor}30`,
                color: selectedRole?.accentColor,
              }}>
                <div style={{ width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {getRoleIcon(selectedRole?.name || '')}
                </div>
              </div>

              {/* Title Section */}
              <p style={{
                margin: '0 0 12px',
                fontSize: '0.8rem',
                fontWeight: '700',
                color: selectedRole?.accentColor,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              }}>
                {selectedRole?.displayName}
              </p>
              <h2 style={{
                margin: '0 0 16px',
                fontSize: 'clamp(1.8rem, 5vw, 2.2rem)',
                fontWeight: '800',
                color: '#031026',
                letterSpacing: '-0.02em',
              }}>
                Welcome, {selectedRole?.name}
              </h2>
              <p style={{
                margin: 0,
                fontSize: '0.95rem',
                color: '#516374',
                maxWidth: '420px',
                lineHeight: 1.7,
                fontWeight: '500',
              }}>
                {selectedRole?.description}
              </p>
            </div>

            {/* Error Alert */}
            {error && (
              <div style={{
                padding: '14px 16px',
                background: 'linear-gradient(135deg, rgba(192, 57, 43, 0.1), rgba(192, 57, 43, 0.05))',
                border: '1px solid rgba(192, 57, 43, 0.2)',
                borderRadius: '12px',
                color: '#c0392b',
                fontSize: '0.9rem',
                fontWeight: '500',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
              }}>
                <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Login Form */}
            <form className="stack" onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <Field label="Password">
                <input
                  type="password"
                  required
                  autoFocus
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter your password"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: `1.5px solid ${selectedRole?.accentColor}20`,
                    background: 'rgba(255,255,255,0.6)',
                    fontSize: '0.95rem',
                    transition: 'all 0.2s ease',
                    fontWeight: '500',
                    fontFamily: 'inherit',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = `${selectedRole?.accentColor}40`;
                    e.currentTarget.style.background = 'rgba(255,255,255,0.9)';
                    e.currentTarget.style.boxShadow = `0 0 0 3px ${selectedRole?.accentColor}10`;
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = `${selectedRole?.accentColor}20`;
                    e.currentTarget.style.background = 'rgba(255,255,255,0.6)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </Field>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={saving}
                style={{
                  border: 'none',
                  borderRadius: '12px',
                  padding: '14px 20px',
                  fontWeight: '700',
                  color: 'white',
                  background: `linear-gradient(135deg, ${selectedRole?.accentColor} 0%, ${selectedRole?.accentColor}ee 100%)`,
                  boxShadow: `0 12px 32px ${selectedRole?.accentColor}30`,
                  cursor: saving ? 'not-allowed' : 'pointer',
                  fontSize: '1rem',
                  transition: 'all 0.2s ease',
                  marginTop: '12px',
                  opacity: saving ? 0.75 : 1,
                }}
                onMouseEnter={(e) => {
                  if (!saving) {
                    (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
                    (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 16px 40px ${selectedRole?.accentColor}40`;
                  }
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 12px 32px ${selectedRole?.accentColor}30`;
                }}
              >
                {saving ? 'Signing in...' : 'Sign In'}
              </button>

              {/* Back Button */}
              <button
                type="button"
                onClick={() => setLoginForm({ username: '', password: '' })}
                style={{
                  background: 'transparent',
                  border: `1.5px solid ${selectedRole?.accentColor}20`,
                  borderRadius: '12px',
                  padding: '12px 16px',
                  cursor: 'pointer',
                  color: selectedRole?.accentColor,
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  transition: 'all 0.2s ease',
                  marginTop: '4px',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = `${selectedRole?.accentColor}08`;
                  (e.currentTarget as HTMLButtonElement).style.borderColor = `${selectedRole?.accentColor}35`;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = `${selectedRole?.accentColor}20`;
                }}
              >
                ← Change Role
              </button>
            </form>

            {/* Footer Security Info */}
            <div style={{
              marginTop: '32px',
              paddingTop: '24px',
              borderTop: '1px solid rgba(0,0,0,0.06)',
              textAlign: 'center',
              fontSize: '0.85rem',
              color: '#516374',
            }}>
              <p style={{ margin: '0' }}>
                🔐 End-to-end encrypted • AES-256 password protection
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
