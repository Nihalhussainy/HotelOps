import { Field } from '../components/Field';
import { units } from '../utils/constants';
import type { Recipe, Ingredient, PurchaseRequest } from '../types';

interface Property {
  id: number;
  code: string;
  name: string;
}

export function MenuPage({ recipes }: { recipes: Recipe[] }) {
  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Menu</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {recipes.map((recipe) => (
          <div key={recipe.id} className="panel">
            <h2 style={{ margin: '0 0 12px', fontSize: '1.3rem' }}>{recipe.name}</h2>
            <div className="signal-list">
              {recipe.ingredients.map((ing) => (
                <div key={ing.ingredientId} style={{ padding: '8px 12px', background: 'rgba(43, 124, 255, 0.06)', borderRadius: '8px', fontSize: '0.9rem' }}>
                  <strong>{ing.ingredientName}</strong>
                  <span style={{ display: 'block', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {ing.quantity} {ing.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PrepareDishPage({
  recipes,
  form,
  setForm,
  onSubmit,
  saving,
  propertyId,
  properties,
}: {
  recipes: Recipe[];
  form: any;
  setForm: any;
  onSubmit: any;
  saving: boolean;
  propertyId: number | null;
  properties: Property[];
}) {
  const selectedRecipe = recipes.find((r) => r.id === parseInt(form.recipeId));
  const currentProperty = properties.find((p) => p.id === propertyId);

  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Prepare Dish</h1>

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

      <div className="split-panel">
        <div className="panel">
          <form className="stack" onSubmit={onSubmit}>
            <Field label="Select Dish">
              <select required value={form.recipeId} onChange={(e) => setForm({ ...form, recipeId: e.target.value })}>
                <option value="">Choose a dish</option>
                {recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>
                    {recipe.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Quantity to Prepare">
              <input type="number" step="1" min="1" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </Field>

            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Preparing...' : 'Prepare Dish'}
            </button>
          </form>
        </div>

        {selectedRecipe && (
          <div className="panel">
            <h2 style={{ margin: '0 0 16px', fontSize: '1.3rem' }}>Recipe: {selectedRecipe.name}</h2>
            <div className="signal-list">
              {selectedRecipe.ingredients.map((ing) => (
                <div key={ing.ingredientId} className="signal muted">
                  <strong>{ing.ingredientName}</strong>
                  <span>
                    {ing.quantity} {ing.unit} × {form.quantity || 1} = {ing.quantity * (parseInt(form.quantity) || 1)} {ing.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ChefPurchaseRequestsPage({
  requestForm,
  setRequestForm,
  onSubmit,
  ingredients,
  purchaseRequests,
  saving,
  propertyId,
  properties,
}: {
  requestForm: any;
  setRequestForm: any;
  onSubmit: any;
  ingredients: Ingredient[];
  purchaseRequests: PurchaseRequest[];
  saving: boolean;
  propertyId: number | null;
  properties: Property[];
}) {
  const chefRequests = purchaseRequests;
  const currentProperty = properties.find((p) => p.id === propertyId);

  return (
    <div className="stack">
      <h1 style={{ margin: '0 0 24px', fontSize: '2rem' }}>Purchase Requests</h1>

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

      <div className="split-panel">
        <div className="panel">
          <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Create New Request</h2>
          <form className="stack" onSubmit={onSubmit}>
            <Field label="Ingredient">
              <select required value={requestForm.ingredientId} onChange={(e) => setRequestForm({ ...requestForm, ingredientId: e.target.value })}>
                <option value="">Select ingredient</option>
                {ingredients.map((ing) => (
                  <option key={ing.id} value={ing.id}>
                    {ing.name}
                  </option>
                ))}
              </select>
            </Field>

            <div className="two-col">
              <Field label="Quantity">
                <input type="number" step="0.001" required value={requestForm.quantity} onChange={(e) => setRequestForm({ ...requestForm, quantity: e.target.value })} />
              </Field>
              <Field label="Unit">
                <select value={requestForm.unit} onChange={(e) => setRequestForm({ ...requestForm, unit: e.target.value })}>
                  {units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Reason">
              <textarea rows={3} value={requestForm.reason} onChange={(e) => setRequestForm({ ...requestForm, reason: e.target.value })} placeholder="Why do you need this?" />
            </Field>

            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create Request'}
            </button>
          </form>
        </div>

        <div className="panel">
          <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Your Requests</h2>
          <div className="signal-list">
            {chefRequests.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No requests yet</p>
            ) : (
              chefRequests.map((req) => (
                <div key={req.id} className={`signal ${req.status === 'APPROVED' ? 'purchase' : req.status === 'REJECTED' ? '' : 'muted'}`} style={req.status === 'REJECTED' ? { borderColor: 'rgba(255, 122, 122, 0.3)' } : undefined}>
                  <strong>{req.ingredientName}</strong>
                  <span>
                    {req.requestedQuantity} {req.unit}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Status: {req.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
