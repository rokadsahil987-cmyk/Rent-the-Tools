export type RentalStatus = 'active' | 'warning' | 'returned';

export type ViewRoute = 'counter' | 'customers';

export interface ToolCatalogItem {
  id: string;
  code: string;
  shortName: string;
  fullName: string;
  brandSpec: string;
  stock: number;
  ratePerHour: number;
  badge?: 'FAST' | 'POPULAR';
}

export interface Customer {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Rental {
  id: string;
  ownerId: string;
  toolId: string;
  toolName: string;
  customerId: string;
  customerName: string;
  date: string; // YYYY-MM-DD
  entryTime: string; // HH:MM
  ratePerHour: number;
  hours: number;
  totalAmount: number;
  status: RentalStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  ID_MAX: 128,
  CUSTOMER_NAME_MIN: 1,
  CUSTOMER_NAME_MAX: 100,
  CUSTOMER_PHONE_MAX: 40,
  CUSTOMER_NOTE_MAX: 160,
  TOOL_ID_MAX: 64,
  TOOL_NAME_MIN: 1,
  TOOL_NAME_MAX: 120,
  CUSTOMER_REF_NAME_MIN: 1,
  CUSTOMER_REF_NAME_MAX: 120,
  RATE_MIN: 0.01,
  RATE_MAX: 10000,
  HOURS_MIN: 0.01,
  HOURS_MAX: 1000,
  TOTAL_MAX: 10000000,
  DATE_REGEX: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  TIME_REGEX: /^[0-9]{2}:[0-9]{2}$/,
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
} as const;
