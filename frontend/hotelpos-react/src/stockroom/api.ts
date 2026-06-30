import type {
  AuthResponse,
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

const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

async function request<T>(path: string, init?: RequestInit & { token?: string }): Promise<T> {
  const { token, ...restInit } = init ?? {};
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(restInit.headers ?? {}),
    },
    ...restInit,
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { detail?: string } | null;
    throw new Error(payload?.detail ?? `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function login(username: string, password: string) {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function getMe(token: string) {
  return request<User>('/api/auth/me', { token });
}

export function listProperties(token: string) {
  return request<Array<{ id: number; code: string; name: string }>>('/api/properties', { token });
}

export function getDashboard(token: string) {
  return request<Dashboard>('/api/dashboard', { token });
}

export function getIngredients(token: string) {
  return request<Ingredient[]>('/api/ingredients', { token });
}

export function getRecipes(token: string) {
  return request<Recipe[]>('/api/recipes', { token });
}

export function getInventory(token: string) {
  return request<InventoryItem[]>('/api/inventory', { token });
}

export function getTransactions(token: string) {
  return request<StockTransaction[]>('/api/transactions', { token });
}

export function receiveStock(token: string, payload: { propertyId: number; ingredientId: number; quantity: number; unit: StockUnit; note?: string }) {
  return request<StockTransaction>('/api/transactions/receive', {
    method: 'POST',
    token,
    body: JSON.stringify({
      propertyId: payload.propertyId,
      ingredientId: payload.ingredientId,
      quantity: payload.quantity,
      unit: payload.unit,
      transactionType: 'RECEIVE',
      note: payload.note,
    }),
  });
}

export function issueStock(token: string, payload: { propertyId: number; ingredientId: number; quantity: number; unit: StockUnit; note?: string }) {
  return request<StockTransaction>('/api/transactions/issue', {
    method: 'POST',
    token,
    body: JSON.stringify({
      propertyId: payload.propertyId,
      ingredientId: payload.ingredientId,
      quantity: payload.quantity,
      unit: payload.unit,
      transactionType: 'ISSUE',
      note: payload.note,
    }),
  });
}

export function wasteStock(token: string, payload: { propertyId: number; ingredientId: number; quantity: number; unit: StockUnit; note?: string }) {
  return request<StockTransaction>('/api/transactions/waste', {
    method: 'POST',
    token,
    body: JSON.stringify({
      propertyId: payload.propertyId,
      ingredientId: payload.ingredientId,
      quantity: payload.quantity,
      unit: payload.unit,
      transactionType: 'WASTE',
      note: payload.note,
    }),
  });
}

export function adjustStock(token: string, payload: { propertyId: number; ingredientId: number; actualQuantity: number; unit: StockUnit; note?: string }) {
  return request<StockTransaction>('/api/transactions/adjust', {
    method: 'POST',
    token,
    body: JSON.stringify({
      propertyId: payload.propertyId,
      ingredientId: payload.ingredientId,
      quantity: payload.actualQuantity,
      unit: payload.unit,
      transactionType: 'ADJUST',
      note: payload.note,
    }),
  });
}

export function prepareDish(token: string, propertyId: number, recipeId: number, quantity: number) {
  return request<StockTransaction[]>(`/api/recipes/${recipeId}/prepare`, {
    method: 'POST',
    token,
    body: JSON.stringify({ propertyId, quantity }),
  });
}

export function getPurchaseRequests(token: string) {
  return request<PurchaseRequest[]>('/api/purchase-requests', { token });
}

export function createPurchaseRequest(token: string, payload: { propertyId: number; ingredientId: number; quantity: number; unit: StockUnit; reason?: string }) {
  return request<PurchaseRequest>('/api/purchase-requests', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function approvePurchaseRequest(token: string, requestId: number, reviewNote?: string) {
  return request<PurchaseRequest>(`/api/purchase-requests/${requestId}/approve`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ reviewNote }),
  });
}

export function rejectPurchaseRequest(token: string, requestId: number, reviewNote?: string) {
  return request<PurchaseRequest>(`/api/purchase-requests/${requestId}/reject`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ reviewNote }),
  });
}

export function getPurchaseOrders(token: string) {
  return request<PurchaseOrder[]>('/api/purchase-orders', { token });
}

export function createPurchaseOrder(token: string, requestId: number) {
  return request<PurchaseOrder>(`/api/purchase-orders/${requestId}`, {
    method: 'POST',
    token,
  });
}