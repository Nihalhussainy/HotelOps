export type UserRole = 'STORE_KEEPER' | 'CHEF' | 'F_AND_B_MANAGER' | 'PURCHASE_MANAGER';

export type StockUnit = 'KG' | 'G' | 'L' | 'ML' | 'PIECE' | 'CASE' | 'PACK';
export type StockTransactionType = 'RECEIVE' | 'ISSUE' | 'CONSUME' | 'WASTE' | 'ADJUST';
export type PurchaseRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PurchaseOrderStatus = 'CREATED' | 'SENT';

export type User = {
  id: number;
  username: string;
  displayName: string;
  role: UserRole;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type Ingredient = {
  id: number;
  name: string;
  category: string;
  baseUnit: StockUnit;
  parLevel: number;
  reorderLevel: number;
  packSize?: number | null;
  active: boolean;
};

export type InventoryItem = {
  propertyId: number;
  propertyName: string;
  ingredientId: number;
  ingredientName: string;
  category: string;
  baseUnit: StockUnit;
  currentQuantity: number;
  parLevel: number;
  reorderLevel: number;
  lowStock: boolean;
};

export type StockTransaction = {
  id: number;
  propertyId: number;
  propertyName: string;
  ingredientId: number;
  ingredientName: string;
  transactionType: StockTransactionType;
  quantity: number;
  unit: StockUnit;
  baseQuantity: number;
  signedBaseQuantity: number;
  referenceType?: string | null;
  referenceNumber?: string | null;
  note?: string | null;
  occurredAt: string;
};

export type Dashboard = {
  propertyId: number | null;
  propertyName: string;
  totalCurrentStock: number;
  totalIngredients: number;
  lowStockCount: number;
  lowStockItems: InventoryItem[];
  recentTransactions: StockTransaction[];
};

export type RecipeIngredient = {
  ingredientId: number;
  ingredientName: string;
  quantity: number;
  unit: StockUnit;
};

export type Recipe = {
  id: number;
  name: string;
  ingredients: RecipeIngredient[];
};

export type PurchaseRequest = {
  id: number;
  ingredientId: number;
  ingredientName: string;
  requestedQuantity: number;
  unit: StockUnit;
  currentStock: number;
  parLevel: number;
  status: PurchaseRequestStatus;
  reason?: string | null;
  reviewNote?: string | null;
  requestedBy: string;
  reviewedBy?: string | null;
  requestedAt: string;
  reviewedAt?: string | null;
};

export type PurchaseOrder = {
  id: number;
  orderNumber: string;
  purchaseRequestId: number;
  ingredientName: string;
  status: PurchaseOrderStatus;
  createdBy: string;
  createdAt: string;
};