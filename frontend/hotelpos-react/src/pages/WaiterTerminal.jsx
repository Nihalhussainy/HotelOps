import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Wifi, WifiOff, ShoppingBag, X, ChevronRight, HelpCircle, ArrowLeft, RefreshCw, ChefHat, LogOut } from 'lucide-react';

export default function WaiterTerminal() {
  const { user, logout, currentOutletId, changeOutlet, outletName, apiUrls, wsUrls } = useAuth();
  const navigate = useNavigate();
  const { showSuccess, showError, showWarning, showInfo } = useNotification();

  const [isOnline, setIsOnline] = useState(true);
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState({});
  const [activeCategory, setActiveCategory] = useState('All');
  
  // Drawer states
  const [selectedTable, setSelectedTable] = useState(null);
  const [cart, setCart] = useState([]);
  
  // Modifiers states
  const [activeMenuItem, setActiveMenuItem] = useState(null);
  const [selectedModifiers, setSelectedModifiers] = useState([]);

  const socketRef = useRef(null);

  useEffect(() => {
    loadOutletData();
    setupWebSocket();
    syncOfflineQueue();

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [currentOutletId, isOnline]);

  const loadOutletData = async () => {
    try {
      if (!isOnline) {
        // Load offline fallback data
        const mockTables = Array.from({ length: 6 }, (_, i) => {
          let id, num;
          if (currentOutletId === 'O1') {
            id = `T${i + 1}`;
            num = i + 1;
          } else if (currentOutletId === 'O2') {
            id = `T${i + 7}`;
            num = i + 11;
          } else {
            id = `T${i + 13}`;
            num = i + 21;
          }
          return { id, outletId: currentOutletId, number: `Table ${num}`, status: 'FREE' };
        });
        setTables(mockTables);
        
        const mockMenu = currentOutletId === 'O1' ? [
          { id: 'M1', name: 'Chicken Biryani', price: 320, category: 'Main Course', outOfStock: false },
          { id: 'M2', name: 'Paneer Butter Masala', price: 280, category: 'Main Course', outOfStock: false },
          { id: 'M3', name: 'Butter Naan', price: 60, category: 'Breads', outOfStock: false },
          { id: 'M5', name: 'Gulab Jamun', price: 90, category: 'Desserts', outOfStock: false }
        ] : [
          { id: 'M6', name: 'Craft Beer Pint', price: 250, category: 'Beverages', outOfStock: false },
          { id: 'M7', name: 'Classic Mojito', price: 300, category: 'Cocktails', outOfStock: false },
          { id: 'M8', name: 'Spicy Chicken Wings', price: 320, category: 'Starters', outOfStock: false }
        ];
        setMenuItems(mockMenu);
        setOrders({});
        return;
      }

      const [tableRes, menuRes, orderRes] = await Promise.all([
        fetch(`${apiUrls.waiter}/api/outlets/${currentOutletId}/tables`),
        fetch(`${apiUrls.waiter}/api/outlets/${currentOutletId}/menu`),
        fetch(`${apiUrls.waiter}/api/outlets/${currentOutletId}/orders`)
      ]);

      if (tableRes.ok && menuRes.ok && orderRes.ok) {
        const tableData = await tableRes.json();
        const menuData = await menuRes.json();
        const orderData = await orderRes.json();

        setTables(tableData);
        setMenuItems(menuData);
        
        const ordsMap = {};
        orderData.forEach(o => {
          ordsMap[o.id] = o;
        });
        setOrders(ordsMap);
      }
    } catch (err) {
      console.warn('API error, falling back to offline state', err);
      setIsOnline(false);
    }
  };

  const setupWebSocket = () => {
    if (!isOnline) return;

    if (socketRef.current) {
      socketRef.current.close();
    }

    const wsUrl = wsUrls.waiter;
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'subscribe', outletId: currentOutletId }));
    };

    socket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'TABLE_UPDATED') {
          const updated = msg.data;
          if (updated.outletId === currentOutletId) {
            setTables(prev => prev.map(t => t.id === updated.id ? updated : t));
          }
        } else if (msg.type === 'ORDER_UPDATED') {
          const updated = msg.data;
          if (updated.outletId === currentOutletId) {
            setOrders(prev => ({ ...prev, [updated.id]: updated }));
            loadOutletData();
          }
        } else if (msg.type === 'STOCK_UPDATED') {
          const updated = msg.data;
          if (updated.outletId === currentOutletId) {
            setMenuItems(prev => prev.map(m => m.id === updated.id ? updated : m));
          }
        }
      } catch (err) {
        console.error('Error parsing WS message', err);
      }
    };

    socket.onclose = () => {
      if (isOnline) {
        setTimeout(setupWebSocket, 3000);
      }
    };
  };

  const getOfflineQueue = () => {
    const str = localStorage.getItem('hp_offline_orders');
    return str ? JSON.parse(str) : [];
  };

  const saveOfflineOrder = (order) => {
    const queue = getOfflineQueue();
    order.id = 'LOCAL-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    order.createdAt = Date.now();
    queue.push(order);
    localStorage.setItem('hp_offline_orders', JSON.stringify(queue));
  };

  const syncOfflineQueue = async () => {
    const queue = getOfflineQueue();
    if (queue.length === 0) return;

    try {
      const res = await fetch(`${apiUrls.waiter}/api/orders/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(queue)
      });
      if (res.ok) {
        showSuccess(`Network sync successful! Synced ${queue.length} offline orders.`);
        localStorage.removeItem('hp_offline_orders');
        loadOutletData();
      }
    } catch (err) {
      console.warn('Sync failed', err);
    }
  };

  const handleToggleOnline = () => {
    const nextState = !isOnline;
    setIsOnline(nextState);
    if (nextState) {
      syncOfflineQueue();
    }
  };

  const handleSwitchOutlet = (outletId) => {
    if (selectedTable) {
      showWarning('Finish open order sheet before switching outlets.');
      return;
    }
    changeOutlet(outletId);
  };

  const openOrderSheet = (table) => {
    if (table.status === 'BILL_REQUESTED' || table.status === 'PAID') {
      showWarning('Table check is locked. Settle payment with cashier.');
      return;
    }
    setSelectedTable(table);
    setCart([]);
  };

  const closeOrderSheet = () => {
    setSelectedTable(null);
    setCart([]);
  };

  const getModifiersForItem = (item) => {
    if (item.category === 'Desserts') {
      return [
        { name: 'Extra Scoop Icecream', price: 60 },
        { name: 'Chocolate Syrup', price: 20 }
      ];
    }
    if (item.category === 'Main Course') {
      return [
        { name: 'Spicy', price: 0 },
        { name: 'Extra Sauce', price: 40 },
        { name: 'Extra Cheese', price: 50 }
      ];
    }
    return [
      { name: 'Extra Butter', price: 20 },
      { name: 'Spicy', price: 0 }
    ];
  };

  const handleItemAddClick = (item) => {
    setActiveMenuItem(item);
    setSelectedModifiers([]);
  };

  const toggleModifier = (mod) => {
    setSelectedModifiers(prev => {
      const idx = prev.findIndex(m => m.name === mod.name);
      if (idx !== -1) {
        return prev.filter(m => m.name !== mod.name);
      } else {
        return [...prev, mod];
      }
    });
  };

  const confirmAddToCart = () => {
    if (!activeMenuItem) return;

    const cartItemId = `${activeMenuItem.id}-${selectedModifiers.map(m => m.name).join(',')}`;
    const existing = cart.find(i => i.cartItemId === cartItemId);
    
    if (existing) {
      setCart(prev => prev.map(i => i.cartItemId === cartItemId ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart(prev => [...prev, {
        cartItemId,
        menuItemId: activeMenuItem.id,
        name: activeMenuItem.name,
        price: activeMenuItem.price,
        modifiers: selectedModifiers,
        quantity: 1,
        status: 'NEW'
      }]);
    }
    setActiveMenuItem(null);
  };

  const getCartTotal = () => {
    let sum = 0;
    cart.forEach(item => {
      const modSum = item.modifiers.reduce((s, m) => s + m.price, 0);
      sum += (item.price + modSum) * item.quantity;
    });
    return sum;
  };

  const handleFireOrder = async () => {
    if (cart.length === 0) return;

    const orderPayload = {
      tableId: selectedTable.id,
      outletId: currentOutletId,
      items: cart,
      status: 'ACTIVE'
    };

    if (!isOnline) {
      saveOfflineOrder(orderPayload);
      showWarning('Network patchy. Saved order locally; will sync automatically.');
      setTables(prev => prev.map(t => t.id === selectedTable.id ? { ...t, status: 'ORDERED' } : t));
      closeOrderSheet();
      return;
    }

    try {
      const res = await fetch(`${apiUrls.waiter}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      if (res.ok) {
        showSuccess('Order fired to kitchen successfully!');
        closeOrderSheet();
        loadOutletData();
      } else {
        showError('Order rejected by server.');
      }
    } catch (err) {
      console.warn('Network issue during fire order. Saving offline...');
      saveOfflineOrder(orderPayload);
      setIsOnline(false);
      closeOrderSheet();
    }
  };

  // Categories
  const categories = ['All', ...new Set(menuItems.map(m => m.category))];
  const filteredMenu = activeCategory === 'All' ? menuItems : menuItems.filter(m => m.category === activeCategory);

  // Active preparation items
  const activeOrdersList = Object.values(orders).filter(o => o.status === 'ACTIVE');

  return (
    <div style={{ display: 'flex', justifyContent: 'center', minHeight: '100vh', background: '#e2e8f0', padding: '1rem 0' }}>
      {/* Mobile Simulator Viewport Frame */}
      <div style={{
        width: '100%',
        maxWidth: '440px',
        minHeight: 'calc(100vh - 2rem)',
        background: '#f8fafc',
        borderRadius: '24px',
        border: '8px solid #0f172a', // clean mockup device border
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        boxShadow: '0 20px 50px rgba(0,0,0,0.15)',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <header style={{
          padding: '1.25rem 1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #e2e8f0',
          background: '#ffffff',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {user?.role === 'manager' ? (
              <button
                onClick={() => navigate('/')}
                title="Back to Hub"
                style={{ background: 'none', border: 'none', color: 'var(--color-primary)', display: 'flex', alignItems: 'center' }}
              >
                <ArrowLeft size={20} />
              </button>
            ) : (
              <button
                onClick={logout}
                title="Sign Out"
                style={{ background: 'none', border: 'none', color: 'var(--color-danger)', display: 'flex', alignItems: 'center' }}
              >
                <LogOut size={20} />
              </button>
            )}
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: '800', color: '#0f172a' }}>Waiter Console</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>{outletName}</span>
            </div>
          </div>

          <button
            onClick={handleToggleOnline}
            className="btn"
            style={{
              padding: '0.35rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              background: isOnline ? '#d1fae5' : '#fee2e2',
              border: `1px solid ${isOnline ? '#34d399' : '#fca5a5'}`,
              color: isOnline ? '#065f46' : '#991b1b'
            }}
          >
            {isOnline ? (
              <>
                <Wifi size={12} />
                ONLINE
              </>
            ) : (
              <>
                <WifiOff size={12} />
                OFFLINE ({getOfflineQueue().length})
              </>
            )}
          </button>
        </header>

        {/* Outlet Switcher (Clean Blue Pills) */}
        <div style={{ display: 'flex', padding: '0.5rem', background: '#f1f5f9', gap: '0.25rem' }}>
          {[
            { id: 'O1', label: 'Deccan Spice' },
            { id: 'O2', label: 'SkyLine Bar' },
            { id: 'O3', label: 'Garden Café' }
          ].map(tab => {
            const isSel = currentOutletId === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleSwitchOutlet(tab.id)}
                style={{
                  flex: 1,
                  padding: '0.5rem 0.25rem',
                  border: 'none',
                  borderRadius: '12px',
                  background: isSel ? 'var(--color-primary)' : 'transparent',
                  color: isSel ? '#ffffff' : 'var(--text-muted)',
                  fontWeight: '700',
                  fontSize: '0.75rem',
                  boxShadow: isSel ? '0 2px 8px rgba(37,99,235,0.2)' : 'none'
                }}
              >
                {tab.label.split(' ')[0]}
              </button>
            );
          })}
        </div>

        {/* Floor Plan & Tables Grid */}
        <main style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <h4 style={{
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              letterSpacing: '0.5px',
              marginBottom: '0.75rem',
              fontWeight: 'bold'
            }}>
              Dining Floor plan
            </h4>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '0.75rem'
            }}>
              {tables.map(t => {
                const activeOrd = activeOrdersList.find(o => o.tableId === t.id);
                const itemsCount = activeOrd?.items?.reduce((acc, curr) => acc + curr.quantity, 0) || 0;

                let style = {};
                switch (t.status) {
                  case 'ORDERED':
                    style = { background: '#fef3c7', border: '1px solid #f59e0b', color: '#b45309' };
                    break;
                  case 'BILL_REQUESTED':
                    style = { background: '#eff6ff', border: '1px solid #3b82f6', color: '#1d4ed8' };
                    break;
                  case 'PAID':
                    style = { background: '#e0f2fe', border: '1px solid #0284c7', color: '#0369a1' };
                    break;
                  default: // FREE
                    style = { background: '#ecfdf5', border: '1px solid #10b981', color: '#047857' };
                }

                return (
                  <div
                    key={t.id}
                    onClick={() => openOrderSheet(t)}
                    style={{
                      aspectRatio: 1,
                      borderRadius: '50%', // circular tables look beautiful and premium!
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      position: 'relative',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.03)',
                      transition: 'all 0.2s',
                      ...style
                    }}
                  >
                    <strong style={{ fontSize: '0.95rem' }}>{t.number.replace('Table ', 'T')}</strong>
                    <span style={{ fontSize: '0.55rem', textTransform: 'uppercase', fontWeight: '800', marginTop: '0.1rem' }}>
                      {t.status}
                    </span>
                    {itemsCount > 0 && (
                      <span style={{
                        position: 'absolute',
                        top: '-2px',
                        right: '-2px',
                        background: 'var(--color-primary)',
                        borderRadius: '10px',
                        fontSize: '0.6rem',
                        color: '#fff',
                        padding: '0.15rem 0.4rem',
                        fontWeight: 'bold',
                        boxShadow: '0 2px 5px rgba(37,99,235,0.3)'
                      }}>
                        {itemsCount}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Prep Tracker Panel - ALWAYS visible for status transparency */}
          <div className="glass" style={{ padding: '1rem', background: '#ffffff' }}>
            <h4 style={{
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              color: 'var(--color-primary)',
              fontWeight: '800',
              marginBottom: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem'
            }}>
              <ChefHat size={14} />
              KDS Live status tracker
            </h4>

            {activeOrdersList.flatMap(o => o.items || []).length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textAlign: 'center', padding: '1rem 0' }}>
                No active kitchen preparations.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {activeOrdersList.flatMap(ord => {
                  const tableObj = tables.find(t => t.id === ord.tableId);
                  return (ord.items || []).map((item, itemIdx) => (
                    <div
                      key={`${ord.id}-${item.id || itemIdx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.75rem',
                        borderBottom: '1px solid #f1f5f9',
                        paddingBottom: '0.4rem'
                      }}
                    >
                      <div>
                        <strong style={{ color: '#0f172a' }}>{tableObj?.number || 'Table'}</strong> - <span style={{ color: '#475569' }}>{item.quantity}x {item.name}</span>
                      </div>
                      <span className={`badge ${
                        item.status === 'NEW' ? 'badge-info' :
                        item.status === 'PREPARING' ? 'badge-warning' :
                        item.status === 'READY' ? 'badge-success' : 'badge-secondary'
                      }`} style={{ fontSize: '0.55rem', padding: '0.15rem 0.35rem' }}>
                        {item.status}
                      </span>
                    </div>
                  ));
                })}
              </div>
            )}
          </div>
        </main>

        {/* Order Sheet Overlay Modal (Slide-Up style) */}
        {selectedTable && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 20,
            display: 'flex',
            alignItems: 'flex-end'
          }}>
            <div className="animate-fade-in" style={{
              width: '100%',
              height: '85vh',
              background: '#ffffff',
              borderTopLeftRadius: '24px',
              borderTopRightRadius: '24px',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 -10px 30px rgba(0,0,0,0.1)'
            }}>
              <div style={{
                padding: '1.25rem 1rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0f172a' }}>Order Sheet: {selectedTable.number}</h3>
                <button
                  onClick={closeOrderSheet}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Categories Scroll */}
              <div style={{
                display: 'flex',
                gap: '0.5rem',
                overflowX: 'auto',
                padding: '0.75rem 1rem',
                borderBottom: '1px solid #e2e8f0',
                background: '#f8fafc'
              }}>
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`btn`}
                    style={{
                      padding: '0.35rem 0.85rem',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      whiteSpace: 'nowrap',
                      background: activeCategory === cat ? 'var(--color-primary)' : '#ffffff',
                      color: activeCategory === cat ? '#ffffff' : 'var(--text-muted)',
                      border: `1px solid ${activeCategory === cat ? 'var(--color-primary)' : '#cbd5e1'}`,
                      boxShadow: activeCategory === cat ? '0 2px 6px rgba(37,99,235,0.2)' : 'none'
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Menu List */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', background: '#f1f5f9' }}>
                {filteredMenu.map(item => (
                  <div
                    key={item.id}
                    className="glass"
                    style={{
                      background: '#ffffff',
                      padding: '0.75rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      border: '1px solid #cbd5e1'
                    }}
                  >
                    <div>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#0f172a' }}>{item.name}</h4>
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: '600' }}>₹{item.price.toFixed(2)}</span>
                    </div>
                    {item.outOfStock ? (
                      <button className="btn btn-secondary btn-disabled" disabled style={{ fontSize: '0.7rem', padding: '0.4rem 0.8rem' }}>
                        Blocked
                      </button>
                    ) : (
                      <button
                        onClick={() => handleItemAddClick(item)}
                        className="btn btn-primary"
                        style={{ fontSize: '0.7rem', padding: '0.4rem 0.8rem' }}
                      >
                        + ADD
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Cart Footer */}
              {cart.length > 0 && (
                <div style={{
                  padding: '1.25rem 1rem',
                  background: '#ffffff',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  boxShadow: '0 -4px 15px rgba(0,0,0,0.05)'
                }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                      {cart.reduce((s, i) => s + i.quantity, 0)} item(s) selected
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--color-primary)' }}>
                      ₹{getCartTotal().toFixed(2)}
                    </div>
                  </div>
                  <button onClick={handleFireOrder} className="btn btn-success" style={{ gap: '0.25rem', padding: '0.8rem 1.5rem', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}>
                    <ShoppingBag size={16} />
                    {isOnline ? 'FIRE ORDER' : 'SAVE OFFLINE'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modifiers Modal Selector */}
        {activeMenuItem && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem'
          }}>
            <div className="glass animate-fade-in" style={{
              background: '#ffffff',
              padding: '1.5rem',
              width: '100%',
              maxWidth: '300px',
              borderRadius: '16px',
              border: '1px solid #cbd5e1'
            }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: '800', textAlign: 'center', marginBottom: '1rem', color: '#0f172a' }}>
                Customize: {activeMenuItem.name}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
                {getModifiersForItem(activeMenuItem).map(mod => {
                  const isSel = selectedModifiers.some(m => m.name === mod.name);
                  return (
                    <div
                      key={mod.name}
                      onClick={() => toggleModifier(mod)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        background: isSel ? 'var(--bg-active-blue)' : '#ffffff',
                        border: `1px solid ${isSel ? 'var(--color-primary)' : '#cbd5e1'}`,
                        color: isSel ? 'var(--text-active-blue)' : '#0f172a',
                        transition: 'all 0.2s'
                      }}
                    >
                      <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>{mod.name}</span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>
                        {mod.price > 0 ? `+₹${mod.price}` : 'Free'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => setActiveMenuItem(null)}
                  className="btn btn-secondary"
                  style={{ flex: 1, padding: '0.5rem' }}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmAddToCart}
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '0.5rem' }}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
