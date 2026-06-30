import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './styles.css';
import {
  approvePurchaseRequest,
  createPurchaseOrder,
  createPurchaseRequest,
  getDashboard,
  getIngredients,
  getInventory,
  getMe,
  getPurchaseOrders,
  getPurchaseRequests,
  getRecipes,
  getTransactions,
  issueStock,
  listProperties,
  login,
  prepareDish,
  receiveStock,
  rejectPurchaseRequest,
} from './api';
import type {
  Dashboard,
  Ingredient,
  InventoryItem,
  PurchaseOrder,
  PurchaseRequest,
  Recipe,
  StockTransaction,
  StockUnit,
  User,
} from './types';

// Import page components
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/Dashboard';
import { InventoryPage, ReceiveStockPage, IssueStockPage, TransactionsPage } from './pages/StoreKeeperPage';
import { MenuPage, PrepareDishPage, ChefPurchaseRequestsPage } from './pages/ChefPage';
import { LowStockPage, ManagerPurchaseRequestsPage } from './pages/FBManagerPage';
import { PurchaseManagerRequestsPage, PurchaseOrdersPage, PurchaseManagerAnalyticsPage } from './pages/PurchaseManagerPage';

// Import shared components
import { ReviewModal } from './components/ReviewModal';

interface Property {
  id: number;
  code: string;
  name: string;
}

export default function StockRoomApp() {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('stockroom.token'));
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState<number | null>(null);

  // Forms
  const [receiveForm, setReceiveForm] = useState({ ingredientId: '', quantity: '', orderedQty: '', damagedQty: '', unit: 'KG' as StockUnit });
  const [issueForm, setIssueForm] = useState({ ingredientId: '', quantity: '', unit: 'KG' as StockUnit });
  const [dishForm, setDishForm] = useState({ recipeId: '', quantity: '1' });
  const [requestForm, setRequestForm] = useState({ ingredientId: '', quantity: '', unit: 'KG' as StockUnit, reason: '' });
  const [reviewForm, setReviewForm] = useState({ reviewNote: '' });
  const [showReviewModal, setShowReviewModal] = useState<{ open: boolean; requestId: number | null; action: 'approve' | 'reject' }>({ open: false, requestId: null, action: 'approve' });

  // Load user and data
  useEffect(() => {
    if (!token) return;
    const authToken = token;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const me = await getMe(authToken);
        setUser(me);
        
        // Load properties
        const propsData = await listProperties(authToken);
        setProperties(propsData);
        if (propsData.length > 0 && !propertyId) {
          setPropertyId(propsData[0].id);
        }
        
        await refreshData(authToken);
        setCurrentPage('dashboard');
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load StockRoom');
        localStorage.removeItem('stockroom.token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [token]);

  async function refreshData(authToken: string) {
    try {
      const [dashboardData, ingredientsData, recipesData, inventoryData, transactionsData, requestsData, ordersData] = await Promise.all([
        getDashboard(authToken),
        getIngredients(authToken),
        getRecipes(authToken),
        getInventory(authToken),
        getTransactions(authToken),
        getPurchaseRequests(authToken),
        getPurchaseOrders(authToken),
      ]);
      setDashboard(dashboardData);
      setIngredients(ingredientsData);
      setRecipes(recipesData);
      setInventory(inventoryData);
      setTransactions(transactionsData);
      setPurchaseRequests(requestsData);
      setPurchaseOrders(ordersData);
    } catch (e) {
      console.error('Failed to refresh data:', e);
    }
  }

  async function handleLogin(username: string, password: string) {
    setSaving(true);
    setError(null);
    try {
      const response = await login(username, password);
      localStorage.setItem('stockroom.token', response.token);
      setToken(response.token);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Login failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleReceiveStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !propertyId) return;
    setSaving(true);
    setError(null);
    try {
      const quantity = parseFloat(receiveForm.quantity);
      if (!quantity || quantity <= 0) throw new Error('Quantity must be positive');

      await receiveStock(token, {
        propertyId,
        ingredientId: parseInt(receiveForm.ingredientId),
        quantity,
        unit: receiveForm.unit as StockUnit,
        note: receiveForm.orderedQty || receiveForm.damagedQty ? `Ordered: ${receiveForm.orderedQty || '0'}, Damaged: ${receiveForm.damagedQty || '0'}` : undefined,
      });
      setReceiveForm({ ingredientId: '', quantity: '', orderedQty: '', damagedQty: '', unit: 'KG' as StockUnit });
      await refreshData(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to receive stock');
    } finally {
      setSaving(false);
    }
  }

  async function handleIssueStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !propertyId) return;
    setSaving(true);
    setError(null);
    try {
      const quantity = parseFloat(issueForm.quantity);
      if (!quantity || quantity <= 0) throw new Error('Quantity must be positive');

      await issueStock(token, {
        propertyId,
        ingredientId: parseInt(issueForm.ingredientId),
        quantity,
        unit: issueForm.unit as StockUnit,
        note: 'Issued to kitchen',
      });
      setIssueForm({ ingredientId: '', quantity: '', unit: 'KG' as StockUnit });
      await refreshData(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to issue stock');
    } finally {
      setSaving(false);
    }
  }

  async function handlePrepareDish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !propertyId) return;
    setSaving(true);
    setError(null);
    try {
      const qty = parseInt(dishForm.quantity);
      if (!qty || qty <= 0) throw new Error('Quantity must be at least 1');

      await prepareDish(token, propertyId, parseInt(dishForm.recipeId), qty);
      setDishForm({ recipeId: '', quantity: '1' });
      await refreshData(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to prepare dish');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreatePurchaseRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !propertyId) return;
    setSaving(true);
    setError(null);
    try {
      const quantity = parseFloat(requestForm.quantity);
      if (!quantity || quantity <= 0) throw new Error('Quantity must be positive');

      await createPurchaseRequest(token, {
        propertyId,
        ingredientId: parseInt(requestForm.ingredientId),
        quantity,
        unit: requestForm.unit as StockUnit,
        reason: requestForm.reason || undefined,
      });
      setRequestForm({ ingredientId: '', quantity: '', unit: 'KG' as StockUnit, reason: '' });
      await refreshData(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create purchase request');
    } finally {
      setSaving(false);
    }
  }

  async function handleApprovePurchaseRequest() {
    if (!token || !showReviewModal.requestId) return;
    setSaving(true);
    setError(null);
    try {
      await approvePurchaseRequest(token, showReviewModal.requestId, reviewForm.reviewNote || undefined);
      setReviewForm({ reviewNote: '' });
      setShowReviewModal({ open: false, requestId: null, action: 'approve' });
      await refreshData(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to approve request');
    } finally {
      setSaving(false);
    }
  }

  async function handleRejectPurchaseRequest() {
    if (!token || !showReviewModal.requestId) return;
    setSaving(true);
    setError(null);
    try {
      await rejectPurchaseRequest(token, showReviewModal.requestId, reviewForm.reviewNote || undefined);
      setReviewForm({ reviewNote: '' });
      setShowReviewModal({ open: false, requestId: null, action: 'approve' });
      await refreshData(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to reject request');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreatePurchaseOrder(requestId: number) {
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      await createPurchaseOrder(token, requestId);
      await refreshData(token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create purchase order');
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('stockroom.token');
    setToken(null);
    setUser(null);
  }

  // Show login screen
  if (!token || !user) {
    return <LoginPage onLogin={handleLogin} error={error} saving={saving} />;
  }

  // Get allowed navigation based on role
  const getNavigation = () => {
    const baseNav: Array<{ id: string; label: string }> = [{ id: 'dashboard', label: 'Dashboard' }];

    if (!user) return baseNav;

    switch (user.role) {
      case 'STORE_KEEPER':
        return [
          ...baseNav,
          { id: 'inventory', label: 'Inventory' },
          { id: 'receive', label: 'Receive Delivery' },
          { id: 'issue', label: 'Issue Stock' },
          { id: 'transactions', label: 'Transaction History' },
        ];
      case 'CHEF':
        return [
          ...baseNav,
          { id: 'inventory', label: 'Current Inventory' },
          { id: 'menu', label: 'Menu' },
          { id: 'prepare', label: 'Prepare Dish' },
          { id: 'requests', label: 'Purchase Requests' },
        ];
      case 'F_AND_B_MANAGER':
        return [
          ...baseNav,
          { id: 'inventory', label: 'Inventory' },
          { id: 'lowstock', label: 'Low Stock' },
          { id: 'requests', label: 'Purchase Requests' },
          { id: 'transactions', label: 'Transaction History' },
        ];
      case 'PURCHASE_MANAGER':
        return [
          ...baseNav,
          { id: 'analytics', label: 'Analytics' },
          { id: 'requests', label: 'Approved Requests' },
          { id: 'orders', label: 'Purchase Orders' },
        ];
      default:
        return baseNav;
    }
  };

  const navigation = getNavigation();

  // Render page content based on role and current page
  const renderContent = () => {
    if (loading) return <div className="panel" style={{ textAlign: 'center' }}>Loading...</div>;

    if (!user) return <div className="panel" style={{ textAlign: 'center' }}>Not authenticated</div>;

    if (currentPage === 'dashboard') {
      return <DashboardPage user={user} dashboard={dashboard} inventory={inventory} transactions={transactions} purchaseRequests={purchaseRequests} purchaseOrders={purchaseOrders} />;
    }

    // STORE KEEPER pages
    if (user.role === 'STORE_KEEPER') {
      if (currentPage === 'inventory') {
        return <InventoryPage inventory={inventory} readOnly={false} />;
      }
      if (currentPage === 'receive') {
        return (
          <ReceiveStockPage
            ingredients={ingredients}
            form={receiveForm}
            setForm={setReceiveForm}
            onSubmit={handleReceiveStock}
            saving={saving}
            propertyId={propertyId}
            properties={properties}
          />
        );
      }
      if (currentPage === 'issue') {
        return (
          <IssueStockPage
            ingredients={ingredients}
            form={issueForm}
            setForm={setIssueForm}
            onSubmit={handleIssueStock}
            saving={saving}
            propertyId={propertyId}
            properties={properties}
          />
        );
      }
      if (currentPage === 'transactions') {
        return <TransactionsPage transactions={transactions} />;
      }
    }

    // CHEF pages
    if (user.role === 'CHEF') {
      if (currentPage === 'inventory') {
        return <InventoryPage inventory={inventory} readOnly={true} />;
      }
      if (currentPage === 'menu') {
        return <MenuPage recipes={recipes} />;
      }
      if (currentPage === 'prepare') {
        return (
          <PrepareDishPage
            recipes={recipes}
            form={dishForm}
            setForm={setDishForm}
            onSubmit={handlePrepareDish}
            saving={saving}
            propertyId={propertyId}
            properties={properties}
          />
        );
      }
      if (currentPage === 'requests') {
        return (
          <ChefPurchaseRequestsPage
            requestForm={requestForm}
            setRequestForm={setRequestForm}
            onSubmit={handleCreatePurchaseRequest}
            ingredients={ingredients}
            purchaseRequests={purchaseRequests}
            saving={saving}
            propertyId={propertyId}
            properties={properties}
          />
        );
      }
    }

    // F&B MANAGER pages
    if (user.role === 'F_AND_B_MANAGER') {
      if (currentPage === 'inventory') {
        return <InventoryPage inventory={inventory} readOnly={true} />;
      }
      if (currentPage === 'lowstock') {
        return <LowStockPage inventory={inventory} />;
      }
      if (currentPage === 'requests') {
        return (
          <ManagerPurchaseRequestsPage
            purchaseRequests={purchaseRequests}
            onOpenReview={(requestId, action) => {
              setReviewForm({ reviewNote: '' });
              setShowReviewModal({ open: true, requestId, action });
            }}
          />
        );
      }
      if (currentPage === 'transactions') {
        return <TransactionsPage transactions={transactions} />;
      }
    }

    // PURCHASE MANAGER pages
    if (user.role === 'PURCHASE_MANAGER') {
      if (currentPage === 'analytics') {
        return (
          <PurchaseManagerAnalyticsPage
            purchaseRequests={purchaseRequests}
            purchaseOrders={purchaseOrders}
            inventory={inventory}
            transactions={transactions}
            recipes={recipes}
          />
        );
      }
      if (currentPage === 'requests') {
        return (
          <PurchaseManagerRequestsPage
            purchaseRequests={purchaseRequests}
            onCreateOrder={handleCreatePurchaseOrder}
          />
        );
      }
      if (currentPage === 'orders') {
        return <PurchaseOrdersPage purchaseOrders={purchaseOrders} />;
      }
    }

    return <div className="panel">Page not found</div>;
  };

  // At this point, both token and user are guaranteed to exist
  if (!token || !user) return null;

  return (
    <div className="app-shell">
      <div className="app-bg" />
      <nav style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.92), rgba(248,252,255,0.94))', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <h1 style={{ margin: 0, fontSize: '1.4rem' }}>🏨 StockRoom</h1>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{user.displayName}</span>
            <span style={{ background: 'rgba(43, 124, 255, 0.1)', border: '1px solid rgba(43, 124, 255, 0.2)', borderRadius: '999px', padding: '4px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
              {user.role === 'STORE_KEEPER' ? '🏪 Store Keeper' : user.role === 'CHEF' ? '👨‍🍳 Chef' : user.role === 'F_AND_B_MANAGER' ? '📋 F&B Manager' : '📦 Purchase Manager'}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              onClick={() => navigate('/')} 
              style={{ background: 'var(--color-primary, #2563eb)', color: '#ffffff', border: 'none', borderRadius: '12px', padding: '8px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
            >
              ← POS Dashboard
            </button>
            <button onClick={handleLogout} style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: '12px', padding: '8px 12px', cursor: 'pointer', color: 'var(--text-muted)' }}>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div style={{ display: 'flex', maxWidth: '1440px', margin: '0 auto' }}>
        {/* Sidebar */}
        <aside style={{ width: '220px', borderRight: '1px solid var(--border)', padding: '24px 0', minHeight: 'calc(100vh - 60px)' }}>
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              style={{
                width: '100%',
                padding: '12px 20px',
                textAlign: 'left',
                background: currentPage === item.id ? 'rgba(43, 124, 255, 0.08)' : 'transparent',
                border: 'none',
                borderLeft: currentPage === item.id ? '3px solid var(--accent)' : '3px solid transparent',
                color: currentPage === item.id ? 'var(--accent-strong)' : 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '0.95rem',
                fontWeight: currentPage === item.id ? 600 : 500,
                transition: 'all 160ms ease',
              }}
              onMouseEnter={(e) => {
                if (currentPage !== item.id) {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(43, 124, 255, 0.04)';
                }
              }}
              onMouseLeave={(e) => {
                if (currentPage !== item.id) {
                  (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                }
              }}
            >
              {item.label}
            </button>
          ))}
        </aside>

        {/* Main content */}
        <main className="app-container" style={{ flex: 1, padding: '40px 24px' }}>
          {error && <div className="alert error">{error}</div>}
          {renderContent()}
        </main>
      </div>

      {/* Review modal for F&B Manager */}
      <ReviewModal
        open={showReviewModal.open}
        action={showReviewModal.action}
        form={reviewForm}
        setForm={setReviewForm}
        onApprove={handleApprovePurchaseRequest}
        onReject={handleRejectPurchaseRequest}
        onClose={() => setShowReviewModal({ open: false, requestId: null, action: 'approve' })}
        saving={saving}
      />
    </div>
  );
}
