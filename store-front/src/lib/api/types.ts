import type { Role } from '@/lib/auth/session-contract';

export type ResponseCode =
  | 'SUCCESS'
  | 'CREATED'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNPROCESSABLE_ENTITY'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE';

export interface ApiResponse<T> {
  status: number;
  code: ResponseCode | string;
  message: string | string[];
  data: T;
  timestamp: string;
}

export type { Role };

export type PaymentMethod = 'PAID' | 'ON_CREDIT';

export type PaymentStatus = 'PENDING' | 'SETTLED';

export type ComponentHealth = 'UP' | 'DOWN';

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  imageUrl: string | null;
}

export interface ClientUser {
  id: string;
  name: string;
  role: Role;
  phone: string | null;
  debt: number;
  mustChangePassword: boolean;
}

export interface PurchaseItemInput {
  productId: string;
  quantity: number;
}

export interface RegisterPurchaseInput {
  requestId: string;
  paymentMethod: PaymentMethod;
  items: PurchaseItemInput[];
}

export interface PurchaseItemResponse {
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface PurchaseResponse {
  id: string;
  requestId: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  total: number;
  createdAt: string;
  items: PurchaseItemResponse[];
}

export interface PurchaseSummaryItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface PurchaseSummary {
  id: string;
  createdAt: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  total: number;
  items: PurchaseSummaryItem[];
}

export interface BillingCycle {
  id: string;
  periodStart: string | null;
  closedAt: string;
  totalAmount: number;
}

export interface ChargeNotice {
  chargeId: string;
  userId: string;
  userName: string;
  amount: number;
  whatsappLink: string | null;
}

export interface BillingCycleDetail {
  id: string;
  periodStart: string | null;
  closedAt: string;
  totalAmount: number;
  notices: ChargeNotice[];
}

export interface HealthStatus {
  status: ComponentHealth;
  database: ComponentHealth;
  uptimeSeconds: number;
  timestamp: string;
}

export interface LoginOption {
  id: string;
  name: string;
}

export interface LoginResult {
  token: string;
  requiresPasswordChange: boolean;
}

export interface FirstLoginResult {
  token: string;
}
