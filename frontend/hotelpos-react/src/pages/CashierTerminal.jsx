import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { ArrowLeft, Receipt, Users, Tag, AlertCircle, Printer, Loader2, LogOut } from 'lucide-react';

export default function CashierTerminal() {
  const { user, logout, currentOutletId, changeOutlet, outletName, apiUrls, wsUrls } = useAuth();
  const navigate = useNavigate();
  const { showSuccess, showError, showWarning } = useNotification();

  const [tables, setTables] = useState([]);
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [splitCount, setSplitCount] = useState(1);
  const [selectedSplitIdx, setSelectedSplitIdx] = useState(0);
  
  // Modals & Overlays
  const [pendingApproval, setPendingApproval] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [receiptData, setReceiptData] = useState(null);

  const socketRef = useRef(null);

  useEffect(() => {
    loadTables();
    setupWebSocket();

    return () => {
      if (socketRef.current) socketRef.current.close();
    };
  }, [currentOutletId]);

  const loadTables = async () => {
    try {
      const res = await fetch(`${apiUrls.cashier}/api/cashier/tables?outletId=${currentOutletId}`);
      if (res.ok) {
        const data = await res.json();
        setTables(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const setupWebSocket = () => {
    if (socketRef.current) socketRef.current.close();

    const socket = new WebSocket(wsUrls.cashier);
    socketRef.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'subscribe', outletId: currentOutletId }));
    };

    socket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'APPROVAL_RESOLVED') {
          if (activeOrder && activeOrder.id === msg.orderId) {
            setPendingApproval(null);
            if (msg.status === 'APPROVED') {
              showSuccess('Discount request approved by manager!');
            } else {
              showError('Discount request rejected by manager.');
            }
            loadActiveCheck(selectedTableId);
          }
        } else if (msg.type === 'PAYMENT_PROCESSED') {
          if (activeOrder && activeOrder.id === msg.orderId) {
            setActiveOrder(prev => prev ? { ...prev, splitsPaid: msg.splitsPaid } : null);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    socket.onclose = () => {
      setTimeout(setupWebSocket, 3000);
    };
  };

  const handleOutletChange = (outletId) => {
    setSelectedTableId(null);
    setActiveOrder(null);
    changeOutlet(outletId);
  };

  const handleTableClick = (tableId) => {
    setSelectedTableId(tableId);
    setSplitCount(1);
    setSelectedSplitIdx(0);
    loadActiveCheck(tableId);
  };

  const loadActiveCheck = async (tableId) => {
    try {
      const res = await fetch(`${apiUrls.cashier}/api/cashier/orders/active-table/${tableId}`);
      if (res.ok) {
        const data = await res.json();
        setActiveOrder(data);
      } else {
        setActiveOrder(null);
      }
    } catch (err) {
      console.error(err);
      setActiveOrder(null);
    }
  };

  const triggerDiscount = async () => {
    if (!activeOrder) return;
    const discountStr = prompt('Enter discount percentage (e.g. 10, 15):', '10');
    if (!discountStr) return;
    const val = parseFloat(discountStr);
    if (isNaN(val) || val <= 0 || val > 100) {
      showWarning('Invalid discount percentage.');
      return;
    }

    try {
      const queryParams = new URLSearchParams({
        type: 'DISCOUNT',
        value: val.toString(),
        description: 'Discount override request from cashier',
        outletId: currentOutletId
      });

      const res = await fetch(`${apiUrls.cashier}/api/cashier/orders/${activeOrder.id}/request-approval?${queryParams}`, {
        method: 'POST'
      });

      if (res.ok) {
        const req = await res.json();
        setPendingApproval(req);
      } else {
        const errText = await res.text();
        showError('Could not submit discount override request: ' + errText);
      }
    } catch (err) {
      console.error(err);
      showError('Failed to submit request due to connection error.');
    }
  };

  const triggerRefund = async () => {
    if (!activeOrder) return;
    if (confirm('Request a cancellation/refund approval from the manager?')) {
      try {
        const queryParams = new URLSearchParams({
          type: 'REFUND',
          value: '0',
          description: 'Cancel/refund check request',
          outletId: currentOutletId
        });

        const res = await fetch(`${apiUrls.cashier}/api/cashier/orders/${activeOrder.id}/request-approval?${queryParams}`, {
          method: 'POST'
        });

        if (res.ok) {
          const req = await res.json();
          setPendingApproval(req);
        } else {
          const errText = await res.text();
          showError('Could not submit cancellation override request: ' + errText);
        }
      } catch (err) {
        console.error(err);
        showError('Failed to submit request due to connection error.');
      }
    }
  };

  const processPayment = async () => {
    if (!activeOrder) return;

    // Construct the splitsPaid array based on split count
    let splitsPaid = Array(splitCount).fill(false);
    if (activeOrder.splitsPaid && activeOrder.splitsPaid.length === splitCount) {
      splitsPaid = [...activeOrder.splitsPaid];
    }
    splitsPaid[selectedSplitIdx] = true;

    try {
      const subtotal = calculateSubtotal(activeOrder);
      const cgst = calculateTax(activeOrder);
      const sgst = calculateTax(activeOrder);
      const discount = calculateDiscount(activeOrder);
      const grandTotal = calculateGrandTotal(activeOrder);

      const queryParams = new URLSearchParams({
        paymentMethod: paymentMethod.toUpperCase(),
        splitCount: splitCount.toString(),
        subtotal: subtotal.toString(),
        cgst: cgst.toString(),
        sgst: sgst.toString(),
        discount: discount.toString(),
        grandTotal: grandTotal.toString(),
        tableId: selectedTableId,
        outletId: currentOutletId
      });

      const res = await fetch(`${apiUrls.cashier}/api/cashier/orders/${activeOrder.id}/pay?${queryParams}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(splitsPaid)
      });

      if (res.ok) {
        const finalReceiptData = {
          orderId: activeOrder.id,
          tableName: tables.find(t => t.id === selectedTableId)?.number || 'Table',
          subtotal: subtotal,
          discount: discount,
          cgst: cgst,
          sgst: sgst,
          grandTotal: grandTotal,
          paymentMethod: paymentMethod,
          splitIndex: selectedSplitIdx,
          splitCount: splitCount
        };
        
        setReceiptData(finalReceiptData);
        setShowReceipt(true);
        
        loadTables();
        setSelectedTableId(null);
        setActiveOrder(null);
      } else {
        const errText = await res.text();
        showError('Failed to settle check payment: ' + errText);
      }
    } catch (err) {
      console.error(err);
      showError('Failed to settle check payment due to connection error.');
    }
  };

  const calculateSubtotal = (order) => {
    if (!order || !order.items) return 0;
    return order.items.reduce((sum, item) => {
      const modSum = item.modifiers?.reduce((s, m) => s + m.price, 0) || 0;
      return sum + (item.price + modSum) * item.quantity;
    }, 0);
  };

  const calculateDiscount = (order) => {
    if (!order) return 0;
    const sub = calculateSubtotal(order);
    if (order.discountApproved) {
      return sub * ((order.discount || 0) / 100);
    }
    return 0;
  };

  const calculateTaxableAmount = (order) => {
    return calculateSubtotal(order) - calculateDiscount(order);
  };

  const calculateTax = (order) => {
    return calculateTaxableAmount(order) * 0.09;
  };

  const calculateGrandTotal = (order) => {
    const taxable = calculateTaxableAmount(order);
    return taxable + (taxable * 0.18);
  };

  const occupiedTables = tables.filter(t => t.status !== 'FREE');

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
            <Receipt size={24} style={{ color: 'var(--color-primary)' }} />
            <h1 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.5px' }}>Cashier Billing Terminal</h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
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

          <span className="badge badge-success" style={{ fontSize: '0.85rem' }}>
            {outletName}
          </span>
        </div>
      </nav>

      {/* Main Billing Grid */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '300px 1fr 380px', height: 'calc(100vh - 65px)', overflow: 'hidden' }}>
        
        {/* Col 1: Occupied Tables List */}
        <aside style={{ borderRight: '1px solid #cbd5e1', background: '#ffffff', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
          <h3 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.5px', fontWeight: '800' }}>
            Occupied Tables
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {occupiedTables.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
                No active checks in this outlet.
              </div>
            ) : (
              occupiedTables.map(t => (
                <div
                  key={t.id}
                  onClick={() => handleTableClick(t.id)}
                  style={{
                    padding: '1rem',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    background: selectedTableId === t.id ? 'var(--bg-active-blue)' : '#f8fafc',
                    border: `1px solid ${selectedTableId === t.id ? 'var(--color-primary)' : '#e2e8f0'}`,
                    color: selectedTableId === t.id ? 'var(--text-active-blue)' : '#0f172a',
                    transition: 'all 0.2s'
                  }}
                >
                  <strong style={{ display: 'block', fontSize: '1rem' }}>{t.number}</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    {t.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Col 2: Check Audit Panel */}
        <section style={{ padding: '2rem', display: 'flex', flexDirection: 'column', overflowY: 'auto', background: '#ffffff' }}>
          {!selectedTableId || !activeOrder ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', textAlign: 'center', margin: 'auto' }}>
              <span style={{ fontSize: '4rem', marginBottom: '1rem' }}>🧾</span>
              <h2 style={{ color: '#0f172a', fontWeight: '800' }}>Verify Active Checks</h2>
              <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Select an occupied table on the left to start payment.</p>
            </div>
          ) : (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1 }}>
              <div style={{ display: 'flex', justify: 'space-between', items: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a' }}>
                    Check details: {tables.find(t => t.id === selectedTableId)?.number}
                  </h2>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>Reference: {activeOrder.id}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="badge badge-warning" style={{ textTransform: 'uppercase' }}>{activeOrder.status}</span>
                </div>
              </div>

              {/* Items List */}
              <div style={{ flex: 1 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #cbd5e1', paddingBottom: '0.5rem' }}>
                      <th style={{ padding: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: '800' }}>Item description</th>
                      <th style={{ padding: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: '800', textAlign: 'center' }}>Qty</th>
                      <th style={{ padding: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: '800', textAlign: 'right' }}>Price</th>
                      <th style={{ padding: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: '800', textAlign: 'right' }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeOrder.items?.map((item, idx) => {
                      const modSum = item.modifiers?.reduce((s, m) => s + m.price, 0) || 0;
                      const unitTotal = item.price + modSum;
                      const lineTotal = unitTotal * item.quantity;
                      const modString = item.modifiers?.map(m => `${m.name} (+₹${m.price})`).join(', ');

                      return (
                        <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '1rem 0' }}>
                            <strong style={{ color: '#0f172a' }}>{item.name}</strong>
                            {modString && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                                Modifiers: {modString}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '1rem 0', textAlign: 'center', color: '#0f172a', fontWeight: '600' }}>{item.quantity}</td>
                          <td style={{ padding: '1rem 0', textAlign: 'right', color: 'var(--text-muted)' }}>₹{item.price.toFixed(2)}</td>
                          <td style={{ padding: '1rem 0', textAlign: 'right', fontWeight: '800', color: 'var(--color-primary)' }}>₹{lineTotal.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Col 3: Checkout Control Panel */}
        <aside style={{ borderLeft: '1px solid #cbd5e1', background: '#ffffff', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto' }}>
          <h3 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.5px', fontWeight: '800' }}>
            Checkout Settlement
          </h3>

          {!activeOrder ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
              No check selected for settlement.
            </div>
          ) : (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1 }}>
              
              {/* Payment Mode */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>Payment Mode</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {['UPI', 'CARD', 'CASH'].map(method => (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`btn`}
                      style={{
                        flex: 1,
                        padding: '0.5rem 0',
                        fontSize: '0.8rem',
                        background: paymentMethod === method ? 'var(--color-primary)' : '#ffffff',
                        border: `1px solid ${paymentMethod === method ? 'var(--color-primary)' : '#cbd5e1'}`,
                        color: paymentMethod === method ? '#ffffff' : '#0f172a'
                      }}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Split options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>Split Settlement</span>
                  <select
                    value={splitCount}
                    onChange={(e) => {
                      setSplitCount(parseInt(e.target.value));
                      setSelectedSplitIdx(0);
                    }}
                    style={{ background: '#ffffff', padding: '0.2rem 0.5rem', fontSize: '0.8rem', borderColor: '#cbd5e1', color: '#0f172a' }}
                  >
                    <option value={1}>Single Payer (No Split)</option>
                    <option value={2}>2-Way Split</option>
                    <option value={3}>3-Way Split</option>
                    <option value={4}>4-Way Split</option>
                  </select>
                </div>

                {splitCount > 1 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.25rem' }}>
                    {Array.from({ length: splitCount }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedSplitIdx(i)}
                        className={`btn`}
                        style={{
                          padding: '0.3rem 0.6rem',
                          fontSize: '0.75rem',
                          borderRadius: '4px',
                          background: selectedSplitIdx === i ? 'var(--bg-active-blue)' : '#ffffff',
                          border: `1px solid ${selectedSplitIdx === i ? 'var(--color-primary)' : '#cbd5e1'}`,
                          color: selectedSplitIdx === i ? 'var(--text-active-blue)' : 'var(--text-muted)'
                        }}
                      >
                        Guest {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Totals Breakdown */}
              <div className="glass" style={{ padding: '1.25rem', background: '#f8fafc', border: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Subtotal</span>
                  <span style={{ fontWeight: '600' }}>₹{calculateSubtotal(activeOrder).toFixed(2)}</span>
                </div>
                {activeOrder.discountApproved && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#047857' }}>
                    <span style={{ fontWeight: '500' }}>Discount ({activeOrder.discount}%)</span>
                    <span style={{ fontWeight: '600' }}>-₹{calculateDiscount(activeOrder).toFixed(2)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>CGST (9%)</span>
                  <span style={{ fontWeight: '600' }}>₹{calculateTax(activeOrder).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>SGST (9%)</span>
                  <span style={{ fontWeight: '600' }}>₹{calculateTax(activeOrder).toFixed(2)}</span>
                </div>

                <hr style={{ border: 'none', borderBottom: '1px solid #cbd5e1', margin: '0.25rem 0' }} />

                <div style={{ display: 'flex', justifySelf: 'flex-end', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: '800' }}>
                  <span style={{ color: '#0f172a' }}>Grand Total</span>
                  <span style={{ color: 'var(--color-primary)' }}>₹{calculateGrandTotal(activeOrder).toFixed(2)}</span>
                </div>

                {splitCount > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-active-blue)', fontWeight: '800', marginTop: '0.25rem' }}>
                    <span>Per Guest Share</span>
                    <span>₹{(calculateGrandTotal(activeOrder) / splitCount).toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    onClick={triggerDiscount}
                    className="btn btn-secondary"
                    style={{ flex: 1, fontSize: '0.85rem', display: 'flex', gap: '0.25rem' }}
                  >
                    <Tag size={14} />
                    Discount
                  </button>
                  <button
                    onClick={triggerRefund}
                    className="btn btn-secondary"
                    style={{ flex: 1, fontSize: '0.85rem', display: 'flex', gap: '0.25rem' }}
                  >
                    <AlertCircle size={14} />
                    Refund
                  </button>
                </div>

                <button
                  onClick={processPayment}
                  className="btn btn-success"
                  style={{ width: '100%', padding: '0.85rem', display: 'flex', gap: '0.5rem', justifyContent: 'center', fontWeight: '800' }}
                >
                  <Printer size={16} />
                  Settle Check
                </button>
              </div>

            </div>
          )}
        </aside>
      </div>

      {/* Approval overlay lock screen */}
      {pendingApproval && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(10px)',
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <Loader2 className="spinner" size={40} style={{ color: 'var(--color-primary)', animation: 'spinner 1s linear infinite' }} />
          <h2 style={{ color: '#0f172a', fontSize: '1.5rem', fontWeight: '800' }}>Manager Override Required</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '400px', fontSize: '0.9rem', fontWeight: '600' }}>
            Request submitted for authorization: <strong style={{ color: 'var(--color-primary)' }}>{pendingApproval.type} ({pendingApproval.discountPercent}%)</strong>.
            The cashier workspace is locked until resolved by the manager.
          </p>
        </div>
      )}

      {/* Printable receipt modal */}
      {showReceipt && receiptData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem'
        }}>
          <div className="animate-fade-in" style={{
            background: '#fff',
            color: '#000',
            width: '320px',
            padding: '1.5rem',
            borderRadius: '4px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
            fontFamily: 'monospace',
            fontSize: '0.85rem',
            border: '1px solid #cbd5e1'
          }}>
            <h3 style={{ textAlign: 'center', margin: 0, fontWeight: 'bold', fontSize: '1.1rem' }}>GRAND PLAZA HOTELS</h3>
            <div style={{ textAlign: 'center', fontSize: '0.75rem', marginTop: '0.2rem' }}>{outletName}</div>
            
            <div style={{ borderBottom: '1px dashed #000', margin: '0.75rem 0' }}></div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Receipt No:</span>
              <span>{receiptData.orderId}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.2rem' }}>
              <span>Table:</span>
              <span>{receiptData.tableName}</span>
            </div>
            
            <div style={{ borderBottom: '1px dashed #000', margin: '0.75rem 0' }}></div>
            
            {activeOrder && activeOrder.items?.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span>{item.quantity}x {item.name}</span>
                <span>₹{(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}

            <div style={{ borderBottom: '1px dashed #000', margin: '0.75rem 0' }}></div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal:</span>
              <span>₹{receiptData.subtotal.toFixed(2)}</span>
            </div>
            {receiptData.discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Discount:</span>
                <span>-₹{receiptData.discount.toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>CGST (9%):</span>
              <span>₹{receiptData.cgst.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>SGST (9%):</span>
              <span>₹{receiptData.sgst.toFixed(2)}</span>
            </div>

            <div style={{ borderBottom: '1px dashed #000', margin: '0.5rem 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1rem' }}>
              <span>GRAND TOTAL:</span>
              <span>₹{receiptData.grandTotal.toFixed(2)}</span>
            </div>
            
            {receiptData.splitCount > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#555', marginTop: '0.2rem' }}>
                <span>Guest {receiptData.splitIndex + 1} Share:</span>
                <span>₹{(receiptData.grandTotal / receiptData.splitCount).toFixed(2)}</span>
              </div>
            )}

            <div style={{ borderBottom: '1px dashed #000', margin: '0.75rem 0' }}></div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Payment Mode:</span>
              <span>{receiptData.paymentMethod}</span>
            </div>
            
            <div style={{ borderBottom: '1px dashed #000', margin: '0.75rem 0' }}></div>
            
            <div style={{ textAlign: 'center', fontWeight: 'bold', marginTop: '0.5rem' }}>THANK YOU!</div>

            <button
              onClick={() => setShowReceipt(false)}
              className="btn"
              style={{
                width: '100%',
                marginTop: '1.5rem',
                background: '#000',
                color: '#fff',
                padding: '0.5rem 0',
                fontFamily: 'sans-serif',
                fontSize: '0.85rem'
              }}
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
