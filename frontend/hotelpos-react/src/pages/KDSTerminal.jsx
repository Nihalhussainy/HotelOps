import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ChefHat, ArrowLeft, RefreshCw, AlertTriangle, ArrowRight, LogOut } from 'lucide-react';

export default function KDSTerminal() {
  const { user, logout, currentOutletId, changeOutlet, outletName, apiUrls, wsUrls } = useAuth();
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [now, setNow] = useState(Date.now());
  const socketRef = useRef(null);

  useEffect(() => {
    loadTickets();
    setupWebSocket();

    const ticker = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    const handleKeyDown = (e) => {
      const key = e.key;
      if (key >= '1' && key <= '9') {
        const idx = parseInt(key) - 1;
        const activeTickets = tickets.filter(t => t.items.some(i => i.status !== 'COMPLETED'));
        activeTickets.sort((a, b) => a.createdAt - b.createdAt);
        if (activeTickets[idx]) {
          bumpTicket(activeTickets[idx].id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearInterval(ticker);
      window.removeEventListener('keydown', handleKeyDown);
      if (socketRef.current) socketRef.current.close();
    };
  }, [currentOutletId, tickets]);

  const loadTickets = async () => {
    try {
      const res = await fetch(`${apiUrls.kds}/api/kds/tickets?outletId=${currentOutletId}`);
      if (res.ok) {
        const data = await res.json();
        setTickets(data);
      }
    } catch (err) {
      console.error('Error loading tickets', err);
    }
  };

  const setupWebSocket = () => {
    if (socketRef.current) socketRef.current.close();

    const socket = new WebSocket(wsUrls.kds);
    socketRef.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'subscribe', outletId: currentOutletId }));
    };

    socket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'TICKET_UPDATED') {
          const updated = msg.data;
          if (updated.outletId === currentOutletId) {
            setTickets(prev => {
              const idx = prev.findIndex(t => t.id === updated.id);
              if (idx !== -1) {
                return prev.map(t => t.id === updated.id ? updated : t);
              } else {
                return [...prev, updated];
              }
            });
          }
        }
      } catch (err) {
        console.error('Error parsing WS message in KDS', err);
      }
    };

    socket.onclose = () => {
      setTimeout(setupWebSocket, 3000);
    };
  };

  const handleOutletChange = (outletId) => {
    changeOutlet(outletId);
  };

  const toggleItemStatus = async (ticketId, itemId, currentStatus) => {
    let nextStatus = 'PREPARING';
    if (currentStatus === 'NEW') nextStatus = 'PREPARING';
    else if (currentStatus === 'PREPARING') nextStatus = 'READY';
    else if (currentStatus === 'READY') nextStatus = 'COMPLETED';
    else if (currentStatus === 'COMPLETED') nextStatus = 'NEW';

    try {
      const res = await fetch(`${apiUrls.kds}/api/kds/tickets/${ticketId}/items/${itemId}/status?status=${nextStatus}`, {
        method: 'POST'
      });
      if (res.ok) {
        const updated = await res.json();
        setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const bumpTicket = async (ticketId) => {
    try {
      const res = await fetch(`${apiUrls.kds}/api/kds/tickets/${ticketId}/bump`, {
        method: 'POST'
      });
      if (res.ok) {
        const updated = await res.json();
        setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const activeTickets = tickets.filter(t => t.items.some(i => i.status !== 'COMPLETED'));
  activeTickets.sort((a, b) => a.createdAt - b.createdAt);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f1f5f9' }}>
      {/* Top Navbar */}
      <nav style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 2rem',
        borderBottom: '1px solid #cbd5e1',
        background: '#ffffff',
        boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {user?.role === 'manager' ? (
            <button
              onClick={() => navigate('/')}
              title="Back to Hub"
              style={{ background: 'none', border: 'none', color: 'var(--color-primary)' }}
            >
              <ArrowLeft size={22} />
            </button>
          ) : (
            <button
              onClick={logout}
              title="Sign Out"
              style={{ background: 'none', border: 'none', color: 'var(--color-danger)' }}
            >
              <LogOut size={22} />
            </button>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ChefHat size={24} style={{ color: 'var(--color-primary)' }} />
            <h1 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.5px' }}>Kitchen Display System</h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          {/* Outlet Select */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase' }}>Scope:</span>
            <select
              value={currentOutletId}
              onChange={(e) => handleOutletChange(e.target.value)}
              style={{ background: '#ffffff', fontSize: '0.85rem', padding: '0.4rem 1rem', borderColor: '#cbd5e1', color: '#0f172a' }}
            >
              <option value="O1">Deccan Spice</option>
              <option value="O2">SkyLine Bar</option>
              <option value="O3">Garden Café</option>
            </select>
          </div>

          <span className="badge badge-info" style={{ fontSize: '0.85rem' }}>
            {outletName}
          </span>
        </div>
      </nav>

      {/* Keyboard Shortcuts Hint Bar */}
      <div style={{
        background: '#eff6ff',
        borderBottom: '1px solid #bfdbfe',
        padding: '0.6rem 2rem',
        fontSize: '0.8rem',
        color: '#1d4ed8',
        fontWeight: '700',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <span>💡</span>
        <span>TOUCH-FREE KITCHEN COMMANDS: Press numbers <strong>[1 - 9]</strong> on your keyboard to instantly BUMP corresponding tickets.</span>
      </div>

      {/* Tickets List Container */}
      <main style={{ flex: 1, padding: '2rem', display: 'flex', gap: '1.25rem', overflowX: 'auto', alignItems: 'flex-start' }}>
        {activeTickets.length === 0 ? (
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            padding: '6rem 0',
            textAlign: 'center'
          }} className="animate-fade-in">
            <span style={{ fontSize: '5rem', marginBottom: '1rem' }}>🍳</span>
            <h2 style={{ color: '#0f172a', fontSize: '1.5rem', fontWeight: 'bold' }}>All Clean!</h2>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>No active tickets in queue. Ready to prepare orders.</p>
          </div>
        ) : (
          activeTickets.map((ticket, index) => {
            const elapsed = Math.floor((now - ticket.createdAt) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            const ageString = `${minutes}m ${seconds}s`;

            let ageStyle = { background: '#d1fae5', color: '#065f46', borderColor: '#a7f3d0' };
            if (elapsed > 120 && elapsed <= 300) {
              ageStyle = { background: '#fef3c7', color: '#92400e', borderColor: '#fde68a' };
            } else if (elapsed > 300) {
              ageStyle = { background: '#fee2e2', color: '#991b1b', borderColor: '#fca5a5', animation: 'pulse-glow 2s infinite' };
            }

            return (
              <div
                key={ticket.id}
                className="glass animate-fade-in"
                style={{
                  width: '320px',
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  maxHeight: 'calc(100vh - 200px)',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.04)'
                }}
              >
                {/* Ticket Header */}
                <div style={{
                  padding: '1rem',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#f8fafc'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {index < 9 && (
                      <span style={{
                        background: 'var(--color-primary)',
                        color: '#fff',
                        fontSize: '0.75rem',
                        fontWeight: '800',
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {index + 1}
                      </span>
                    )}
                    <span style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>{ticket.tableName}</span>
                  </div>

                  <span style={{
                    fontSize: '0.8rem',
                    fontWeight: '800',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '6px',
                    border: '1px solid',
                    ...ageStyle
                  }}>
                    {ageString}
                  </span>
                </div>

                {/* Ticket Body Items */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '0.5rem 0' }}>
                  {ticket.items.map((item, itemIdx) => {
                    const isCompleted = item.status === 'COMPLETED';
                    const modsText = item.modifiers?.map(m => m.name).join(', ');

                    return (
                      <div
                        key={item.id || itemIdx}
                        onClick={() => toggleItemStatus(ticket.id, item.id, item.status)}
                        title="Click to progress item status"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.85rem 1.25rem',
                          borderBottom: '1px solid #f1f5f9',
                          cursor: 'pointer',
                          background: isCompleted ? '#f8fafc' : 'transparent',
                          opacity: isCompleted ? 0.45 : 1,
                          transition: 'all 0.2s',
                          borderLeft: '4px solid transparent'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.borderLeftColor = 'var(--color-primary)'}
                        onMouseLeave={(e) => e.currentTarget.style.borderLeftColor = 'transparent'}
                      >
                        <div style={{ textDecoration: isCompleted ? 'line-through' : 'none' }}>
                          <span style={{ fontWeight: 'bold', color: 'var(--color-primary)', marginRight: '0.5rem' }}>
                            {item.quantity}x
                          </span>
                          <span style={{ color: '#0f172a', fontWeight: '600' }}>{item.name}</span>
                          {modsText && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                              ({modsText})
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <span className={`badge ${
                            item.status === 'NEW' ? 'badge-info' :
                            item.status === 'PREPARING' ? 'badge-warning' :
                            item.status === 'READY' ? 'badge-success' : 'badge-secondary'
                          }`} style={{ fontSize: '0.6rem', fontWeight: '800' }}>
                            {item.status}
                          </span>
                          <ArrowRight size={10} style={{ color: 'var(--text-muted)' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Ticket Footer Bump */}
                <div style={{ padding: '1rem', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                  <button
                    onClick={() => bumpTicket(ticket.id)}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '0.6rem', fontWeight: '800' }}
                  >
                    BUMP TICKET
                  </button>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}
