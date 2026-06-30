import { formatNumber } from '../utils/formatters';
import type { InventoryItem, PurchaseRequest } from '../types';

export function LowStockPage({ inventory }: { inventory: InventoryItem[] }) {
  const lowStockItems = inventory.filter((i) => i.lowStock);

  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Low Stock Ingredients</h1>
      <div className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Current</th>
                <th>Par Level</th>
                <th>Gap</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.map((item) => (
                <tr key={item.ingredientId}>
                  <td>{item.ingredientName}</td>
                  <td style={{ color: 'var(--danger)' }}>{formatNumber(item.currentQuantity)}</td>
                  <td>{formatNumber(item.parLevel)}</td>
                  <td style={{ fontWeight: 600, color: 'var(--warning)' }}>
                    {formatNumber(Math.max(0, item.parLevel - item.currentQuantity))}
                  </td>
                  <td>{item.baseUnit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ManagerPurchaseRequestsPage({
  purchaseRequests,
  onOpenReview,
}: {
  purchaseRequests: PurchaseRequest[];
  onOpenReview: (requestId: number, action: 'approve' | 'reject') => void;
}) {
  const pendingRequests = purchaseRequests.filter((r) => r.status === 'PENDING');

  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Purchase Requests</h1>

      <div className="panel">
        <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Pending Requests ({pendingRequests.length})</h2>
        {pendingRequests.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No pending requests</p>
        ) : (
          <div className="signal-list">
            {pendingRequests.map((req) => (
              <div key={req.id} className="signal purchase">
                <strong>{req.ingredientName}</strong>
                <span>
                  {req.requestedQuantity} {req.unit} • Requested by {req.requestedBy}
                </span>
                {req.reason && <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Reason: {req.reason}</span>}
                <div className="two-col" style={{ marginTop: '8px' }}>
                  <button className="tab" onClick={() => onOpenReview(req.id, 'approve')}>
                    Approve
                  </button>
                  <button className="tab" onClick={() => onOpenReview(req.id, 'reject')}>
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel">
        <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Approved Requests</h2>
        <div className="signal-list">
          {purchaseRequests
            .filter((r) => r.status === 'APPROVED')
            .map((req) => (
              <div key={req.id} className="signal muted">
                <strong>{req.ingredientName}</strong>
                <span>{req.requestedQuantity} {req.unit}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
