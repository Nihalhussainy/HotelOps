import type { StockUnit } from '../types';

export const units: StockUnit[] = ['KG', 'G', 'L', 'ML', 'PIECE', 'CASE', 'PACK'];

export const ROLES = {
  STORE_KEEPER: 'STORE_KEEPER',
  CHEF: 'CHEF',
  F_AND_B_MANAGER: 'F_AND_B_MANAGER',
  PURCHASE_MANAGER: 'PURCHASE_MANAGER',
} as const;

export const ROLE_CONFIG = {
  storekeeper: {
    username: 'storekeeper',
    label: 'Store Keeper',
    displayName: 'Store Keeper',
    name: 'Kavitha',
    icon: '📦',
    description: 'Manage incoming deliveries, issue stock to kitchen, and log daily adjustments.',
    keywords: 'Receive · Issue · Adjust',
    accentColor: '#2563eb',
    avatarBg: 'linear-gradient(135deg, #3b82f6 0%, #1e40af 100%)',
  },
  chef: {
    username: 'chef',
    label: 'Chef',
    displayName: 'Head Chef',
    name: 'Ramesh',
    icon: '👨‍🍳',
    description: 'Check live ingredient stock, browse standardized recipes, and raise purchase requests.',
    keywords: 'Stock · Recipes · Requests',
    accentColor: '#059669',
    avatarBg: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
  },
  fbmanager: {
    username: 'fbmanager',
    label: 'F&B Manager',
    displayName: 'F&B Manager',
    name: 'Arjun',
    icon: '📊',
    description: 'Monitor property costs, approve kitchen requests, and run month-end reconciliations.',
    keywords: 'Dashboard · Approvals · Reports',
    accentColor: '#7c3aed',
    avatarBg: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)',
  },
  purchasemanager: {
    username: 'purchasemanager',
    label: 'Purchase Manager',
    displayName: 'Purchase Manager',
    name: 'Meena',
    icon: '🛒',
    description: 'Oversee requests and stock alerts across all hotel properties in the chain.',
    keywords: 'Chain · Requests · Stock Alerts',
    accentColor: '#e11d48',
    avatarBg: 'linear-gradient(135deg, #f43f5e 0%, #be123c 100%)',
  },
};
