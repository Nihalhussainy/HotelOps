import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sparkles, X, User, ChefHat, Receipt, ShieldAlert } from 'lucide-react';

export default function DemoQuickSwitcher() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null; // Only show when logged in

  const handleRoleSwitch = async (username, targetPath) => {
    await login(username, 'password');
    setIsOpen(false);
    navigate(targetPath);
  };

  return (
    <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 1000 }}>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          background: 'var(--color-primary)',
          color: '#ffffff',
          border: 'none',
          padding: '0.75rem 1.25rem',
          borderRadius: '50px',
          fontWeight: 'bold',
          fontSize: '0.85rem',
          cursor: 'pointer',
          boxShadow: '0 4px 15px rgba(37, 99, 235, 0.4)',
          transition: 'all 0.2s'
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
      >
        <Sparkles size={16} />
        Demo Switcher
      </button>

      {/* Popover Card */}
      {isOpen && (
        <div 
          className="glass animate-fade-in"
          style={{
            position: 'absolute',
            bottom: '60px',
            right: 0,
            width: '280px',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '16px',
            padding: '1.25rem',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h4 style={{ fontSize: '0.85rem', fontWeight: '800', color: '#0f172a' }}>Demo Quick Switcher</h4>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '600' }}>Active: {user.username} ({user.role})</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ borderBottom: '1px solid #e2e8f0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button
              onClick={() => handleRoleSwitch('waiter1', '/waiter')}
              className="btn btn-secondary"
              style={{
                justifyContent: 'flex-start',
                gap: '0.75rem',
                fontSize: '0.8rem',
                padding: '0.5rem 0.75rem',
                textAlign: 'left',
                width: '100%'
              }}
            >
              <User size={14} style={{ color: 'var(--color-primary)' }} />
              Switch to Waiter (waiter1)
            </button>

            <button
              onClick={() => handleRoleSwitch('kitchen1', '/kds')}
              className="btn btn-secondary"
              style={{
                justifyContent: 'flex-start',
                gap: '0.75rem',
                fontSize: '0.8rem',
                padding: '0.5rem 0.75rem',
                textAlign: 'left',
                width: '100%'
              }}
            >
              <ChefHat size={14} style={{ color: 'var(--color-warning)' }} />
              Switch to KDS Chef (kitchen1)
            </button>

            <button
              onClick={() => handleRoleSwitch('cashier1', '/cashier')}
              className="btn btn-secondary"
              style={{
                justifyContent: 'flex-start',
                gap: '0.75rem',
                fontSize: '0.8rem',
                padding: '0.5rem 0.75rem',
                textAlign: 'left',
                width: '100%'
              }}
            >
              <Receipt size={14} style={{ color: 'var(--color-success)' }} />
              Switch to Cashier (cashier1)
            </button>

            <button
              onClick={() => handleRoleSwitch('manager1', '/')}
              className="btn btn-secondary"
              style={{
                justifyContent: 'flex-start',
                gap: '0.75rem',
                fontSize: '0.8rem',
                padding: '0.5rem 0.75rem',
                textAlign: 'left',
                width: '100%'
              }}
            >
              <ShieldAlert size={14} style={{ color: '#a855f7' }} />
              Switch to Manager (manager1)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
