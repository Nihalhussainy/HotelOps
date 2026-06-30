import { InventoryTable } from '../components/InventoryTable';
import { Field } from '../components/Field';
import { units } from '../utils/constants';
import { formatNumber } from '../utils/formatters';
import type { Ingredient, InventoryItem, StockTransaction } from '../types';

interface Property {
  id: number;
  code: string;
  name: string;
}

export function InventoryPage({ inventory, readOnly }: { inventory: InventoryItem[]; readOnly: boolean }) {
  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>
        {readOnly ? 'Current Inventory' : 'Inventory'}
      </h1>
      <InventoryTable items={inventory} />
    </div>
  );
}

export function ReceiveStockPage({
  ingredients,
  form,
  setForm,
  onSubmit,
  saving,
  propertyId,
  properties,
}: {
  ingredients: Ingredient[];
  form: any;
  setForm: any;
  onSubmit: any;
  saving: boolean;
  propertyId: number | null;
  properties: Property[];
}) {
  const currentProperty = properties.find((p) => p.id === propertyId);

  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Receive Delivery</h1>

      {currentProperty && (
        <div className="panel" style={{ background: 'rgba(43, 124, 255, 0.06)', border: '1px solid rgba(43, 124, 255, 0.2)' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span style={{ fontSize: '1.4rem' }}>📍</span>
            <div>
              <p style={{ margin: '0 0 4px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 700 }}>LOCATION</p>
              <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#0f5fe6' }}>{currentProperty.name}</p>
            </div>
          </div>
        </div>
      )}

      <div className="panel">
        <form className="stack" onSubmit={onSubmit}>
          <Field label="Ingredient">
            <select required value={form.ingredientId} onChange={(e) => setForm({ ...form, ingredientId: e.target.value })}>
              <option value="">Select ingredient</option>
              {ingredients.map((ing) => (
                <option key={ing.id} value={ing.id}>
                  {ing.name} ({ing.baseUnit})
                </option>
              ))}
            </select>
          </Field>

          <div className="two-col">
            <Field label="Quantity Received">
              <input type="number" step="0.001" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </Field>
            <Field label="Unit">
              <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="two-col">
            <Field label="Ordered Quantity (optional)">
              <input type="number" step="0.001" value={form.orderedQty} onChange={(e) => setForm({ ...form, orderedQty: e.target.value })} />
            </Field>
            <Field label="Damaged Quantity (optional)">
              <input type="number" step="0.001" value={form.damagedQty} onChange={(e) => setForm({ ...form, damagedQty: e.target.value })} />
            </Field>
          </div>

          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Receive Stock'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function IssueStockPage({
  ingredients,
  form,
  setForm,
  onSubmit,
  saving,
  propertyId,
  properties,
}: {
  ingredients: Ingredient[];
  form: any;
  setForm: any;
  onSubmit: any;
  saving: boolean;
  propertyId: number | null;
  properties: Property[];
}) {
  const currentProperty = properties.find((p) => p.id === propertyId);

  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Issue Stock</h1>

      {currentProperty && (
        <div className="panel" style={{ background: 'rgba(43, 124, 255, 0.06)', border: '1px solid rgba(43, 124, 255, 0.2)' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span style={{ fontSize: '1.4rem' }}>📍</span>
            <div>
              <p style={{ margin: '0 0 4px', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 700 }}>LOCATION</p>
              <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#0f5fe6' }}>{currentProperty.name}</p>
            </div>
          </div>
        </div>
      )}

      <div className="panel">
        <form className="stack" onSubmit={onSubmit}>
          <Field label="Ingredient">
            <select required value={form.ingredientId} onChange={(e) => setForm({ ...form, ingredientId: e.target.value })}>
              <option value="">Select ingredient</option>
              {ingredients.map((ing) => (
                <option key={ing.id} value={ing.id}>
                  {ing.name} ({ing.baseUnit})
                </option>
              ))}
            </select>
          </Field>

          <div className="two-col">
            <Field label="Quantity to Issue">
              <input type="number" step="0.001" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </Field>
            <Field label="Unit">
              <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <button type="submit" className="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Issue to Kitchen'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function TransactionsPage({ transactions }: { transactions: StockTransaction[] }) {
  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Transaction History</h1>
      <div className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Unit</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, 20).map((txn) => (
                <tr key={txn.id}>
                  <td>{txn.ingredientName}</td>
                  <td>{txn.transactionType}</td>
                  <td style={{ fontWeight: 600, color: txn.signedBaseQuantity < 0 ? 'var(--danger)' : 'var(--success)' }}>
                    {txn.signedBaseQuantity < 0 ? '−' : '+'}
                    {formatNumber(Math.abs(txn.signedBaseQuantity))}
                  </td>
                  <td>{txn.unit}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{new Date(txn.occurredAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
