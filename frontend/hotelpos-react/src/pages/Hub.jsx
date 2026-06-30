import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Smartphone, ChefHat, Receipt, ShieldAlert, LogOut, CheckCircle2, Package } from 'lucide-react';

export default function Hub() {
  const { user, logout, currentOutletId, changeOutlet, outletName } = useAuth();
  const navigate = useNavigate();

  const terminals = [
    {
      title: 'Waiter Mobile Terminal',
      description: 'Floor plan layouts, circular table indicators, offline order queue, and live KDS status tracking.',
      icon: Smartphone,
      path: '/waiter',
      color: 'var(--color-primary)',
      badge: 'Mobile Scoped'
    },
    {
      title: 'Kitchen Display Board (KDS)',
      description: 'Real-time kitchen order preparation tickets, age escalators, and touch-free bump shortcuts [1-9].',
      icon: ChefHat,
      path: '/kds',
      color: 'var(--color-warning)',
      badge: 'Touch-free optimized'
    },
    {
      title: 'Cashier Terminal',
      description: 'Check settle audits, multi-guest split payments, CGST/SGST tax math, and manager approvals overlay.',
      icon: Receipt,
      path: '/cashier',
      color: 'var(--color-success)',
      badge: 'Desktop/POS'
    },
    {
      title: 'Manager Control Center',
      description: 'Multi-outlet KPI matrix, discount/refund approvals lock, stock locking, and shift close reports.',
      icon: ShieldAlert,
      path: '/manager',
      color: '#a855f7',
      badge: 'Admin Panel'
    },
    {
      title: 'StockRoom Inventory Panel',
      description: 'Hotel raw materials management: receive deliveries, issue stocks to kitchen, track wastage, and PO requests.',
      icon: Package,
      path: '/stockroom',
      color: '#e11d48',
      badge: 'Inventory Console'
    }
  ];

  return (
    <div style={{ minHeight: '100vh', padding: '2.5rem 1.5rem', background: '#f1f5f9', position: 'relative' }}>
      {/* Visual background decoration */}
      <div style={{
        position: 'absolute',
        top: '10%',
        right: '15%',
        width: '400px',
        height: '400px',
        background: 'rgba(37, 99, 235, 0.05)',
        filter: 'blur(100px)',
        borderRadius: '50%',
        zIndex: 0
      }} />

      <div style={{ maxWidth: '1000px', margin: '0 auto', position: 'relative', zIndex: 1 }} className="animate-fade-in">
        {/* Top Header */}
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '3rem',
          paddingBottom: '1.5rem',
          borderBottom: '1px solid #cbd5e1'
        }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.5px' }}>
              Hotel<span style={{ color: 'var(--color-primary)' }}>POS</span> Dashboard Cockpit
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem', fontWeight: '600' }}>
              Welcome back, <strong style={{ color: '#0f172a' }}>{user?.username}</strong> ({user?.role})
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Global Outlet Select */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '800' }}>Active Scope</span>
              <select
                value={currentOutletId}
                onChange={(e) => changeOutlet(e.target.value)}
                style={{ padding: '0.4rem 1.5rem 0.4rem 0.75rem', fontSize: '0.8rem', background: '#ffffff', borderColor: '#cbd5e1', color: '#0f172a' }}
              >
                <option value="O1">Deccan Spice</option>
                <option value="O2">SkyLine Bar</option>
                <option value="O3">Garden Café</option>
              </select>
            </div>

            <button
              onClick={logout}
              className="btn btn-secondary"
              style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </header>

        {/* System Health Check Status */}
        <section className="glass" style={{ padding: '1rem 1.5rem', marginBottom: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#ffffff', borderColor: '#cbd5e1' }}>
          <CheckCircle2 size={18} style={{ color: 'var(--color-success)' }} />
          <span style={{ fontSize: '0.85rem', color: '#0f172a', fontWeight: '600' }}>
            Operational context initialized for <strong style={{ color: 'var(--color-primary)' }}>{outletName}</strong>. REST and WebSocket channels open.
          </span>
        </section>

        {/* Terminals Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.5rem'
        }}>
          {terminals.map((term, idx) => {
            const Icon = term.icon;
            return (
              <div
                key={idx}
                className="glass"
                onClick={() => navigate(term.path)}
                style={{
                  padding: '2rem',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {/* Visual hover border decoration */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '4px',
                  height: '100%',
                  background: term.color
                }} />

                <div style={{ display: 'flex', justify: 'space-between', items: 'flex-start' }}>
                  <div style={{
                    padding: '0.75rem',
                    borderRadius: '12px',
                    background: `rgba(37, 99, 235, 0.05)`,
                    border: '1px solid rgba(37,99,235,0.08)',
                    color: term.color
                  }}>
                    <Icon size={24} />
                  </div>
                  <span className="badge badge-info" style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: 'var(--text-muted)' }}>
                    {term.badge}
                  </span>
                </div>

                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', marginBottom: '0.5rem', color: '#0f172a' }}>
                    {term.title}
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4', fontWeight: '500' }}>
                    {term.description}
                  </p>
                </div>

                <div style={{
                  marginTop: 'auto',
                  fontSize: '0.85rem',
                  fontWeight: '700',
                  color: term.color,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem'
                }}>
                  Launch Terminal &rarr;
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
