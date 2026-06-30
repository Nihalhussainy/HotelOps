import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { ArrowLeft, ShieldCheck, DollarSign, Activity, AlertCircle, BarChart3, RotateCw, Sparkles, Check, X } from 'lucide-react';

export default function ManagerConsole() {
  const { currentOutletId, changeOutlet, outletName, apiUrls, wsUrls } = useAuth();
  const navigate = useNavigate();
  const { showSuccess, showError } = useNotification();

  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [outletMetrics, setOutletMetrics] = useState({});
  const [maxRevenue, setMaxRevenue] = useState(1000);
  const [allOutlets, setAllOutlets] = useState([]);
  
  // Dashboard overall stats
  const [dashboardStats, setDashboardStats] = useState({
    totalRevenue: 0,
    activeOrders: 0
  });

  const managerSocketRef = useRef(null);
  const waiterSocketRef = useRef(null);

  useEffect(() => {
    loadAllData();
    setupWebSockets();

    return () => {
      if (managerSocketRef.current) managerSocketRef.current.close();
      if (waiterSocketRef.current) waiterSocketRef.current.close();
    };
  }, [currentOutletId]);

  const loadAllData = async () => {
    try {
      // 1. Fetch approvals
      const approvalsRes = await fetch(`${apiUrls.manager}/api/manager/approvals/pending`);
      if (approvalsRes.ok) {
        const approvalsData = await approvalsRes.json();
        setPendingApprovals(approvalsData);
      }

      // 2. Fetch selected outlet menu
      const menuRes = await fetch(`${apiUrls.waiter}/api/outlets/${currentOutletId}/menu`);
      if (menuRes.ok) {
        const menuData = await menuRes.json();
        setMenuItems(menuData);
      }

      // 3. Fetch all outlets
      const outletsRes = await fetch(`${apiUrls.waiter}/api/outlets`);
      if (outletsRes.ok) {
        const outletsList = await outletsRes.json();
        setAllOutlets(outletsList);

        const metricsMap = {};
        let calculatedMaxRev = 1000;
        let selectedOutletRev = 0;
        let selectedOutletActive = 0;

        await Promise.all(outletsList.map(async (outlet) => {
          try {
            const [ordersRes, tablesRes] = await Promise.all([
              fetch(`${apiUrls.waiter}/api/outlets/${outlet.id}/orders`),
              fetch(`${apiUrls.waiter}/api/outlets/${outlet.id}/tables`)
            ]);

            if (ordersRes.ok && tablesRes.ok) {
              const ordersData = await ordersRes.json();
              const tablesData = await tablesRes.json();

              let revenue = 0;
              let closedChecks = 0;
              let activeTables = tablesData.filter(t => t.status !== 'FREE').length;
              let totalTables = tablesData.length || 6;

              ordersData.forEach(o => {
                const total = calculateOrderTotal(o);
                if (o.status === 'PAID') {
                  revenue += total;
                  closedChecks++;
                } else if (o.status === 'ACTIVE' && outlet.id === currentOutletId) {
                  selectedOutletActive++;
                }
              });

              if (revenue > calculatedMaxRev) {
                calculatedMaxRev = revenue;
              }

              if (outlet.id === currentOutletId) {
                selectedOutletRev = revenue;
              }

              metricsMap[outlet.id] = {
                revenue,
                closedChecks,
                activeTables,
                totalTables
              };
            }
          } catch (err) {
            console.error(`Error loading metrics for outlet ${outlet.id}`, err);
          }
        }));

        setOutletMetrics(metricsMap);
        setMaxRevenue(calculatedMaxRev);
        setDashboardStats({
          totalRevenue: selectedOutletRev,
          activeOrders: selectedOutletActive
        });
      }
    } catch (err) {
      console.error('Error fetching manager console data', err);
    }
  };

  const setupWebSockets = () => {
    // 1. Manager WS
    if (managerSocketRef.current) managerSocketRef.current.close();
    const managerSocket = new WebSocket(wsUrls.manager);
    managerSocketRef.current = managerSocket;

    managerSocket.onopen = () => {
      managerSocket.send(JSON.stringify({ type: 'subscribe', outletId: currentOutletId }));
    };

    managerSocket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'APPROVAL_REQUESTED') {
          const req = msg.data;
          setPendingApprovals(prev => {
            if (prev.some(r => r.id === req.id)) return prev;
            return [...prev, req];
          });
        } else if (msg.type === 'APPROVAL_RESOLVED') {
          const resolved = msg.data;
          setPendingApprovals(prev => prev.filter(r => r.id !== resolved.id));
        }
      } catch (err) {
        console.error(err);
      }
    };

    managerSocket.onclose = () => {
      setTimeout(setupWebSockets, 3000);
    };

    // 2. Waiter WS
    if (waiterSocketRef.current) waiterSocketRef.current.close();
    const waiterSocket = new WebSocket(wsUrls.waiter);
    waiterSocketRef.current = waiterSocket;

    waiterSocket.onopen = () => {
      waiterSocket.send(JSON.stringify({ type: 'subscribe', outletId: currentOutletId }));
    };

    waiterSocket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'ORDER_UPDATED' || msg.type === 'TABLE_UPDATED' || msg.type === 'STOCK_UPDATED' || msg.type === 'Z_REPORT_RUN') {
          loadAllData();
        }
      } catch (err) {
        console.error(err);
      }
    };
  };

  const handleResolveApproval = async (reqId, approve) => {
    const actionParam = approve ? 'APPROVE' : 'REJECT';
    try {
      const res = await fetch(`${apiUrls.manager}/api/manager/approvals/${reqId}/resolve?action=${actionParam}`, {
        method: 'POST'
      });
      if (res.ok) {
        setPendingApprovals(prev => prev.filter(r => r.id !== reqId));
        loadAllData();
      } else {
        showError('Failed to resolve override action.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStock = async (itemId, currentOutOfStock) => {
    try {
      const nextStockState = !currentOutOfStock;
      const res = await fetch(`${apiUrls.manager}/api/manager/menu/${itemId}/stock?outOfStock=${nextStockState}`, {
        method: 'POST'
      });
      if (res.ok) {
        setMenuItems(prev => prev.map(item => item.id === itemId ? { ...item, outOfStock: nextStockState } : item));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleZReport = async (outletId) => {
    const name = allOutlets.find(o => o.id === outletId)?.name || 'Outlet';
    if (confirm(`Run Z-Report Shift Close for ${name}? This will clear shift and free tables.`)) {
      try {
        // Fetch paid orders from Waiter Service to compile shift sales
        const ordersRes = await fetch(`${apiUrls.waiter}/api/outlets/${outletId}/orders`);
        if (!ordersRes.ok) throw new Error("Could not load outlet orders");
        const ordersList = await ordersRes.json();
        
        const paid = ordersList.filter(o => o.status === 'PAID');
        
        let gross = 0;
        let net = 0;
        let tax = 0;
        let disc = 0;
        let cash = 0, card = 0, upi = 0;

        paid.forEach(o => {
          let sub = 0;
          o.items?.forEach(item => {
            const mSum = item.modifiers?.reduce((s, m) => s + m.price, 0) || 0;
            sub += (item.price + mSum) * item.quantity;
          });
          const d = o.discountApproved ? sub * ((o.discount || 0) / 100) : 0;
          const taxable = sub - d;
          const t = taxable * 0.18;
          const grand = taxable + t;

          gross += sub;
          disc += d;
          tax += t;
          net += grand;

          const method = (o.paymentMethod || '').toUpperCase();
          if (method === 'CASH') cash += grand;
          else if (method === 'CARD') card += grand;
          else upi += grand;
        });

        const queryParams = new URLSearchParams({
          grossSales: gross.toString(),
          netSales: net.toString(),
          totalDiscount: disc.toString(),
          totalTax: tax.toString(),
          totalOrders: paid.length.toString(),
          cashSales: cash.toString(),
          cardSales: card.toString(),
          upiSales: upi.toString()
        });

        const res = await fetch(`${apiUrls.manager}/api/manager/outlets/${outletId}/z-report?${queryParams}`, {
          method: 'POST'
        });

        if (res.ok) {
          showSuccess('Shift Z-Report shift close successfully saved and registered.');
          loadAllData();
        } else {
          const errText = await res.text();
          showError('Failed to generate shift Z-report: ' + errText);
        }
      } catch (err) {
        console.error(err);
        showError('Failed to generate shift closure: ' + err.message);
      }
    }
  };

  const calculateOrderTotal = (o) => {
    let sub = 0;
    o.items?.forEach(item => {
      const modSum = item.modifiers?.reduce((sum, m) => sum + m.price, 0) || 0;
      sub += (item.price + modSum) * item.quantity;
    });
    const disc = o.discountApproved ? sub * ((o.discount || 0) / 100) : 0;
    const taxable = sub - disc;
    return taxable + (taxable * 0.18);
  };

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
          <button
            onClick={() => navigate('/')}
            style={{ background: 'none', border: 'none', color: 'var(--color-primary)' }}
          >
            <ArrowLeft size={22} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={24} style={{ color: 'var(--color-primary)' }} />
            <h1 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.5px' }}>Manager Dashboard Portal</h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase' }}>Scope:</span>
            <select
              value={currentOutletId}
              onChange={(e) => changeOutlet(e.target.value)}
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

      {/* Main Grid content */}
      <main style={{ flex: 1, padding: '2rem', display: 'grid', gridTemplateColumns: '1fr 380px', gap: '2rem', overflowY: 'auto' }}>
        
        {/* Left Column: Stats Matrix and Stock Toggles */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="glass" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', background: '#ffffff' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', color: '#059669' }}>
                <DollarSign size={28} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Revenue (Settled)</span>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a', marginTop: '0.2rem' }}>
                  ₹{dashboardStats.totalRevenue.toFixed(2)}
                </h2>
              </div>
            </div>

            <div className="glass" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', background: '#ffffff' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'rgba(37, 99, 235, 0.1)', color: 'var(--color-primary)' }}>
                <Activity size={28} />
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Active Orders</span>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#0f172a', marginTop: '0.2rem' }}>
                  {dashboardStats.activeOrders}
                </h2>
              </div>
            </div>
          </div>

          {/* Outlet Summary & Comparison Grid */}
          <div className="glass" style={{ padding: '2rem', background: '#ffffff' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0f172a', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={18} style={{ color: 'var(--color-primary)' }} />
              Dynamic Property Summary Matrix
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
              {allOutlets.map(outlet => {
                const metrics = outletMetrics[outlet.id] || { revenue: 0, closedChecks: 0, activeTables: 0, totalTables: 6 };
                const isSelected = outlet.id === currentOutletId;
                const propertyLabel = outlet.propertyId === 'P1' ? 'Hyderabad' : 'Bengaluru';
                
                return (
                  <div
                    key={outlet.id}
                    className="glass"
                    style={{
                      padding: '1.5rem',
                      background: isSelected ? 'var(--bg-active-blue)' : '#f8fafc',
                      border: isSelected ? '2px solid var(--color-primary)' : '1px solid #cbd5e1',
                      boxShadow: isSelected ? '0 4px 15px rgba(37,99,235,0.06)' : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <h4 style={{ fontWeight: '800', fontSize: '1.05rem', color: '#0f172a' }}>{outlet.name}</h4>
                      <span style={{ fontSize: '0.65rem', background: 'rgba(0,0,0,0.05)', color: 'var(--text-muted)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 'bold' }}>
                        {propertyLabel}
                      </span>
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                        <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Sales Revenue</span>
                        <strong style={{ color: '#0f172a' }}>₹{metrics.revenue.toFixed(2)}</strong>
                      </div>
                      <div style={{ height: '6px', background: '#cbd5e1', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          background: 'var(--color-primary)',
                          width: `${(metrics.revenue / maxRevenue) * 100}%`,
                          transition: 'width 0.4s ease'
                        }} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1.25rem', fontWeight: '600' }}>
                      <span>Active Tables: <strong>{metrics.activeTables}/{metrics.totalTables}</strong></span>
                      <span>Completed Checks: <strong>{metrics.closedChecks}</strong></span>
                    </div>

                    <button
                      onClick={() => handleZReport(outlet.id)}
                      className="btn btn-secondary"
                      style={{ width: '100%', padding: '0.5rem', fontSize: '0.8rem', borderRadius: '6px' }}
                    >
                      Run Z-Report Shift Close
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Menu Stock locks */}
          <div className="glass" style={{ padding: '2rem', background: '#ffffff' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0f172a', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} style={{ color: 'var(--color-primary)' }} />
              Menu Stock Availability Manager
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
              {menuItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => handleToggleStock(item.id, item.outOfStock)}
                  className={`btn`}
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    textAlign: 'left',
                    justifyContent: 'space-between',
                    background: item.outOfStock ? '#fee2e2' : '#ecfdf5',
                    border: `1px solid ${item.outOfStock ? 'var(--color-danger)' : '#a7f3d0'}`,
                    color: item.outOfStock ? '#991b1b' : '#047857'
                  }}
                >
                  <span style={{ fontWeight: '700' }}>{item.name}</span>
                  <span style={{
                    fontSize: '0.65rem',
                    padding: '0.15rem 0.4rem',
                    borderRadius: '4px',
                    fontWeight: '800',
                    background: item.outOfStock ? 'var(--color-danger)' : 'var(--color-success)',
                    color: '#fff'
                  }}>
                    {item.outOfStock ? 'BLOCKED' : 'IN STOCK'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: Approvals list */}
        <aside className="glass" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: 'calc(100vh - 120px)', overflowY: 'auto', background: '#ffffff' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={18} style={{ color: 'var(--color-warning)' }} />
            Pending Authorizations
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
            {pendingApprovals.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyCenter: 'center', color: 'var(--text-muted)', textAlign: 'center', padding: '4rem 0', margin: 'auto' }}>
                <span style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>✅</span>
                <p style={{ fontSize: '0.85rem', fontWeight: '600' }}>No pending cashier approvals.</p>
              </div>
            ) : (
              pendingApprovals.map(req => (
                <div
                  key={req.id}
                  className="glass animate-fade-in"
                  style={{
                    padding: '1.25rem',
                    background: '#fef3c7',
                    border: '1px solid #fde68a'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span style={{ fontWeight: '800', color: '#92400e', fontSize: '0.9rem' }}>{req.id}</span>
                    <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>{req.type}</span>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: '#92400e', marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontWeight: '600' }}>
                    <span>Target Order: <strong>{req.orderId}</strong></span>
                    {req.type === 'DISCOUNT' && (
                      <span>Discount Target: <strong>{req.discountPercent}%</strong></span>
                    )}
                    <span>Notes: <em>{req.description}</em></span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      onClick={() => handleResolveApproval(req.id, false)}
                      className="btn btn-secondary"
                      style={{ flex: 1, padding: '0.4rem', fontSize: '0.8rem', display: 'flex', gap: '0.25rem', justifyContent: 'center', background: '#ffffff', borderColor: '#cbd5e1', color: '#ef4444' }}
                    >
                      <X size={14} />
                      Reject
                    </button>
                    <button
                      onClick={() => handleResolveApproval(req.id, true)}
                      className="btn btn-success"
                      style={{ flex: 1, padding: '0.4rem', fontSize: '0.8rem', display: 'flex', gap: '0.25rem', justifyContent: 'center', fontWeight: '800' }}
                    >
                      <Check size={14} />
                      Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

      </main>
    </div>
  );
}
