import { Metric } from '../components/Metric';
import { formatNumber, computeTopIngredients, countOrderStatus, aggregateIngredientUsage, computeRecipeUsage, computeAverageApprovalTime, countPendingRequestAgeBuckets } from '../utils/formatters';
import type { PurchaseRequest, PurchaseOrder, InventoryItem, StockTransaction, Recipe } from '../types';

export function PurchaseManagerRequestsPage({
  purchaseRequests,
  onCreateOrder,
}: {
  purchaseRequests: PurchaseRequest[];
  onCreateOrder: (requestId: number) => Promise<void>;
}) {
  const approvedRequests = purchaseRequests.filter((r) => r.status === 'APPROVED');

  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Approved Purchase Requests</h1>
      <div className="panel">
        {approvedRequests.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No approved requests available</p>
        ) : (
          <div className="signal-list">
            {approvedRequests.map((req) => (
              <div key={req.id} className="signal purchase">
                <strong>{req.ingredientName}</strong>
                <span>
                  {req.requestedQuantity} {req.unit} • Approved by {req.reviewedBy}
                </span>
                <button className="tab" onClick={() => onCreateOrder(req.id)} style={{ marginTop: '8px' }}>
                  Create Purchase Order
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function PurchaseOrdersPage({ purchaseOrders }: { purchaseOrders: PurchaseOrder[] }) {
  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Purchase Orders</h1>
      <div className="panel">
        {purchaseOrders.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No purchase orders yet</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Ingredient</th>
                  <th>Status</th>
                  <th>Created By</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrders.map((order) => (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 600 }}>{order.orderNumber}</td>
                    <td>{order.ingredientName}</td>
                    <td>
                      <span className={`pill ${order.status === 'SENT' ? 'danger' : ''}`}>{order.status}</span>
                    </td>
                    <td>{order.createdBy}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{new Date(order.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function PurchaseManagerAnalyticsPage({
  purchaseRequests,
  purchaseOrders,
  inventory,
  transactions,
  recipes,
}: {
  purchaseRequests: PurchaseRequest[];
  purchaseOrders: PurchaseOrder[];
  inventory: InventoryItem[];
  transactions: StockTransaction[];
  recipes: Recipe[];
}) {
  const approvedRequests = purchaseRequests.filter((r) => r.status === 'APPROVED');
  const pendingRequests = purchaseRequests.filter((r) => r.status === 'PENDING');
  const requestAgeBuckets = countPendingRequestAgeBuckets(pendingRequests);
  const topIngredients = computeTopIngredients(purchaseRequests);
  const orderStatusCounts = countOrderStatus(purchaseOrders);
  const avgApprovalTime = computeAverageApprovalTime(approvedRequests);
  const ingredientUsage = aggregateIngredientUsage(transactions);
  const recipeUsage = computeRecipeUsage(transactions, recipes);

  return (
    <div className="stack">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: '2rem' }}>Purchase Analytics</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: '48ch' }}>
            Visual insights for the purchase manager role, including request velocity, order status, approval cadence, and low stock signals.
          </p>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <span className="pill" style={{ fontSize: '0.9rem' }}>Data refreshed from current session</span>
        </div>
      </div>

      <div className="metrics-grid">
        <Metric title="Approved Requests" value={String(approvedRequests.length)} tone="emerald" />
        <Metric title="Pending Requests" value={String(pendingRequests.length)} tone="amber" />
        <Metric title="Purchase Orders" value={String(purchaseOrders.length)} tone="blue" />
        <Metric title="Transactions" value={String(transactions.length)} tone="rose" />
        <Metric title="Avg Approval Time" value={avgApprovalTime} tone="blue" />
      </div>

      <div className="content-grid">
        <div className="panel">
          <div className="panel-head compact">
            <div>
              <p className="panel-kicker">Request Trends</p>
              <h2>Top Requested Ingredients</h2>
            </div>
          </div>
          <div className="chart-grid">
            {topIngredients.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No requests available yet.</p>
            ) : (
              topIngredients.map((item) => (
                <div key={item.ingredientName} className="chart-row">
                  <span className="chart-label">{item.ingredientName}</span>
                  <div className="chart-meter">
                    <div className="chart-fill" style={{ width: `${item.percentage}%` }} />
                  </div>
                  <span style={{ width: '40px', textAlign: 'right' }}>{(item.count as number) || 0}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head compact">
            <div>
              <p className="panel-kicker">Consumption</p>
              <h2>Top Ingredients Used</h2>
            </div>
          </div>
          <div className="chart-grid">
            {ingredientUsage.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No consumption data available.</p>
            ) : (
              ingredientUsage.map((item) => (
                <div key={item.ingredientName} className="chart-row">
                  <span className="chart-label">{item.ingredientName}</span>
                  <div className="chart-meter">
                    <div className="chart-fill" style={{ width: `${item.percentage}%` }} />
                  </div>
                  <span style={{ width: '40px', textAlign: 'right' }}>{(item.total as number).toFixed(2)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="content-grid">
        <div className="panel">
          <div className="panel-head compact">
            <div>
              <p className="panel-kicker">Dish Production</p>
              <h2>Recipes Prepared</h2>
            </div>
          </div>
          <div className="chart-grid">
            {recipeUsage.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No dish preparation data available.</p>
            ) : (
              recipeUsage.map((item) => (
                <div key={item.recipeName} className="chart-row">
                  <span className="chart-label">{item.recipeName}</span>
                  <div className="chart-meter">
                    <div className="chart-fill" style={{ width: `${item.percentage}%` }} />
                  </div>
                  <span style={{ width: '40px', textAlign: 'right' }}>{(item.count as number) || 0}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head compact">
            <div>
              <p className="panel-kicker">Order Health</p>
              <h2>Order Status Breakdown</h2>
            </div>
          </div>
          <div className="chart-grid">
            {Object.entries(orderStatusCounts)
              .filter(([key]) => key !== 'total')
              .map(([status, count]) => (
                <div key={status} className="chart-row">
                  <span className="chart-label">{status}</span>
                  <div className="chart-meter">
                    <div className="chart-fill" style={{ width: `${(orderStatusCounts.total as number) > 0 ? ((count as number) / (orderStatusCounts.total as number)) * 100 : 0}%` }} />
                  </div>
                  <span style={{ width: '40px', textAlign: 'right' }}>{count as number}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="content-grid">
        <div className="panel">
          <div className="panel-head compact">
            <div>
              <p className="panel-kicker">Approval Workflow</p>
              <h2>Pending Request Age</h2>
            </div>
          </div>
          <div className="chart-grid">
            {Object.entries(requestAgeBuckets).map(([bucket, count]) => (
              <div key={bucket} className="chart-row">
                <span className="chart-label">{bucket}</span>
                <div className="chart-meter">
                  <div className="chart-fill" style={{ width: `${pendingRequests.length > 0 ? (count / pendingRequests.length) * 100 : 0}%` }} />
                </div>
                <span style={{ width: '40px', textAlign: 'right' }}>{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head compact">
            <div>
              <p className="panel-kicker">Inventory Signals</p>
              <h2>Low Stock Alerts</h2>
            </div>
          </div>
          <div className="signal-list">
            {inventory.filter((item) => item.lowStock).slice(0, 5).map((item) => (
              <div key={item.ingredientId} className="signal warning">
                <strong>{item.ingredientName}</strong>
                <span>{formatNumber(item.currentQuantity)} {item.baseUnit} remaining</span>
              </div>
            ))}
            {inventory.filter((item) => item.lowStock).length === 0 && <p style={{ color: 'var(--text-muted)' }}>No low stock alerts right now.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
