import { Metric } from '../components/Metric';
import { TransactionsList } from '../components/TransactionsList';
import { formatNumber } from '../utils/formatters';
import type { User, Dashboard, InventoryItem, StockTransaction, PurchaseRequest, PurchaseOrder } from '../types';

const getRoleEmoji = (role: string) => {
  const emojiMap: Record<string, string> = {
    STORE_KEEPER: '📦',
    CHEF: '👨‍🍳',
    F_AND_B_MANAGER: '📊',
    PURCHASE_MANAGER: '🛒',
  };
  return emojiMap[role] || '👤';
};

const getRoleColor = (role: string) => {
  const colorMap: Record<string, string> = {
    STORE_KEEPER: '#2b7cff',
    CHEF: '#ff6b6b',
    F_AND_B_MANAGER: '#ffa500',
    PURCHASE_MANAGER: '#06b6d4',
  };
  return colorMap[role] || '#2b7cff';
};

export function DashboardPage({
  user,
  dashboard,
  inventory,
  transactions,
  purchaseRequests,
  purchaseOrders,
}: {
  user: User;
  dashboard: Dashboard | null;
  inventory: InventoryItem[];
  transactions: StockTransaction[];
  purchaseRequests: PurchaseRequest[];
  purchaseOrders: PurchaseOrder[];
}) {
  if (!dashboard) return null;

  const lowStockItems = inventory.filter((i) => i.lowStock);
  const pendingRequests = purchaseRequests.filter((r) => r.status === 'PENDING');

  return (
    <div className="stack" style={{ maxWidth: '1280px', margin: '0 auto' }}>
      {/* Header Section */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        marginBottom: '40px',
        paddingBottom: '32px',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          background: `linear-gradient(135deg, ${getRoleColor(user!.role)}22, ${getRoleColor(user!.role)}08)`,
          border: `2px solid ${getRoleColor(user!.role)}33`,
          fontSize: '28px',
        }}>
          {getRoleEmoji(user!.role)}
        </div>
        <div>
          <p style={{ margin: '0 0 4px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Welcome back
          </p>
          <h1 style={{ margin: '0', fontSize: 'clamp(1.8rem, 5vw, 2.4rem)', fontWeight: '700', color: '#0b1b2b' }}>
            {user!.displayName}
          </h1>
        </div>
      </div>

      {/* Metrics Grid */}
      <div style={{ marginBottom: '40px' }}>
        <div className="metrics-grid">
          {user!.role === 'STORE_KEEPER' && (
            <>
              <Metric title="Total Ingredients" value={String(dashboard.totalIngredients)} tone="blue" />
              <Metric title="Current Stock Items" value={String(Math.round(dashboard.totalCurrentStock))} tone="amber" />
              <Metric title="Low Stock Count" value={String(lowStockItems.length)} tone="rose" />
              <Metric title="Recent Transactions" value={String(transactions.length)} tone="emerald" />
            </>
          )}

          {user!.role === 'CHEF' && (
            <>
              <Metric title="Available Ingredients" value={String(inventory.length)} tone="blue" />
              <Metric title="Low Stock Items" value={String(lowStockItems.length)} tone="rose" />
              <Metric title="Dishes Available" value={String(2)} tone="emerald" />
              <Metric title="Pending Requests" value={String(pendingRequests.length)} tone="amber" />
            </>
          )}

          {user!.role === 'F_AND_B_MANAGER' && (
            <>
              <Metric title="Total Ingredients" value={String(dashboard.totalIngredients)} tone="blue" />
              <Metric title="Low Stock Count" value={String(lowStockItems.length)} tone="rose" />
              <Metric title="Pending Requests" value={String(pendingRequests.length)} tone="amber" />
              <Metric title="Recent Transactions" value={String(transactions.length)} tone="emerald" />
            </>
          )}

          {user!.role === 'PURCHASE_MANAGER' && (
            <>
              <Metric title="Approved Requests" value={String(purchaseRequests.filter((r) => r.status === 'APPROVED').length)} tone="emerald" />
              <Metric title="Pending Requests" value={String(pendingRequests.length)} tone="amber" />
              <Metric title="Total Requests" value={String(purchaseRequests.length)} tone="blue" />
              <Metric title="Purchase Orders" value={String(purchaseOrders.length)} tone="rose" />
            </>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
        gap: '24px',
        marginBottom: '40px',
      }}>
        {/* Left Column */}
        <div className="panel" style={{
          padding: '24px',
          borderRadius: '20px',
          border: '1px solid var(--border)',
          background: 'linear-gradient(135deg, var(--surface-strong) 0%, var(--surface-tint) 100%)',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.04)',
          transition: 'all 0.3s ease',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px',
          }}>
            <div style={{
              width: '4px',
              height: '24px',
              borderRadius: '2px',
              background: `linear-gradient(135deg, ${getRoleColor(user!.role)}, ${getRoleColor(user!.role)}cc)`,
            }} />
            <h2 style={{ margin: '0', fontSize: '1.1rem', fontWeight: '700', color: '#0b1b2b' }}>
              {user!.role === 'STORE_KEEPER' && 'Low Stock Alert'}
              {user!.role === 'CHEF' && 'Low Stock Ingredients'}
              {user!.role === 'F_AND_B_MANAGER' && 'Low Stock Alerts'}
              {user!.role === 'PURCHASE_MANAGER' && 'Quick Overview'}
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {user!.role === 'PURCHASE_MANAGER' ? (
              <div style={{
                padding: '16px',
                background: 'rgba(43, 124, 255, 0.06)',
                border: '1px solid rgba(43, 124, 255, 0.12)',
                borderRadius: '12px',
                fontSize: '0.95rem',
                color: 'var(--text-muted)',
                lineHeight: '1.6',
              }}>
                <strong style={{ color: '#0b1b2b', display: 'block', marginBottom: '8px' }}>📈 Advanced Analytics</strong>
                Switch to the Analytics tab for deeper insights, trends, and detailed reports on purchase performance.
              </div>
            ) : (
              lowStockItems.slice(0, 5).map((item) => (
                <div
                  key={item.ingredientId}
                  style={{
                    padding: '14px 16px',
                    background: 'rgba(192, 57, 43, 0.06)',
                    border: '1px solid rgba(192, 57, 43, 0.12)',
                    borderRadius: '12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(192, 57, 43, 0.10)';
                    e.currentTarget.style.borderColor = 'rgba(192, 57, 43, 0.18)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(192, 57, 43, 0.06)';
                    e.currentTarget.style.borderColor = 'rgba(192, 57, 43, 0.12)';
                  }}
                >
                  <div>
                    <strong style={{ color: '#0b1b2b', display: 'block', marginBottom: '4px' }}>
                      {item.ingredientName}
                    </strong>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      Current: <strong>{formatNumber(item.currentQuantity)}</strong> {item.baseUnit} | Par: <strong>{formatNumber(item.parLevel)}</strong>
                    </span>
                  </div>
                  <div style={{
                    padding: '6px 12px',
                    background: '#c0392b',
                    color: 'white',
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                  }}>
                    LOW
                  </div>
                </div>
              ))
            )}
            {lowStockItems.length === 0 && user!.role !== 'PURCHASE_MANAGER' && (
              <div style={{
                padding: '20px',
                textAlign: 'center',
                color: 'var(--text-muted)',
              }}>
                <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>✓</span>
                No low stock items
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="panel" style={{
          padding: '24px',
          borderRadius: '20px',
          border: '1px solid var(--border)',
          background: 'linear-gradient(135deg, var(--surface-strong) 0%, var(--surface-tint) 100%)',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.04)',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px',
          }}>
            <div style={{
              width: '4px',
              height: '24px',
              borderRadius: '2px',
              background: `linear-gradient(135deg, ${getRoleColor(user!.role)}, ${getRoleColor(user!.role)}cc)`,
            }} />
            <h2 style={{ margin: '0', fontSize: '1.1rem', fontWeight: '700', color: '#0b1b2b' }}>
              {user!.role === 'CHEF' && 'Your Purchase Requests'}
              {user!.role === 'F_AND_B_MANAGER' && 'Pending Purchase Requests'}
              {user!.role === 'STORE_KEEPER' && 'Recent Transactions'}
              {user!.role === 'PURCHASE_MANAGER' && 'Approved Requests'}
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {user!.role === 'STORE_KEEPER' ? (
              transactions.slice(0, 5).length > 0 ? (
                <TransactionsList transactions={transactions.slice(0, 5)} />
              ) : (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>📋</span>
                  No transactions yet
                </div>
              )
            ) : (
              <>
                {(user!.role === 'CHEF'
                  ? pendingRequests
                  : user!.role === 'F_AND_B_MANAGER'
                  ? pendingRequests
                  : purchaseRequests.filter((r) => r.status === 'APPROVED')
                )
                  .slice(0, 5)
                  .map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '14px 16px',
                        background: 'rgba(43, 124, 255, 0.06)',
                        border: '1px solid rgba(43, 124, 255, 0.12)',
                        borderRadius: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(43, 124, 255, 0.10)';
                        e.currentTarget.style.borderColor = 'rgba(43, 124, 255, 0.18)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(43, 124, 255, 0.06)';
                        e.currentTarget.style.borderColor = 'rgba(43, 124, 255, 0.12)';
                      }}
                    >
                      <div>
                        <strong style={{ color: '#0b1b2b', display: 'block', marginBottom: '4px' }}>
                          {item.ingredientName}
                        </strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          {item.requestedQuantity} {item.unit}
                          {user!.role === 'F_AND_B_MANAGER' && ` • By ${item.requestedBy}`}
                        </span>
                      </div>
                      <div style={{
                        padding: '6px 12px',
                        background: item.status === 'APPROVED' ? '#0a8a5f' : '#c07a00',
                        color: 'white',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                      }}>
                        {item.status}
                      </div>
                    </div>
                  ))}
                {(user!.role === 'CHEF'
                  ? pendingRequests
                  : user!.role === 'F_AND_B_MANAGER'
                  ? pendingRequests
                  : purchaseRequests.filter((r) => r.status === 'APPROVED')
                ).length === 0 && (
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '8px' }}>✓</span>
                    No requests to display
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div style={{
        padding: '20px 24px',
        background: 'linear-gradient(135deg, rgba(43, 124, 255, 0.08), rgba(118, 212, 255, 0.04))',
        border: '1px solid rgba(43, 124, 255, 0.12)',
        borderRadius: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        color: 'var(--text-muted)',
        fontSize: '0.95rem',
      }}>
        <span style={{ fontSize: '1.2rem' }}>ℹ️</span>
        <span>
          Last updated <strong style={{ color: '#0b1b2b' }}>just now</strong> • All data is real-time and automatically synced with your warehouse system
        </span>
      </div>
    </div>
  );
}
