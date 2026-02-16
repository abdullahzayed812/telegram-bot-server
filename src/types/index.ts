export interface User {
  id: number;
  telegram_id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  selected_level?: "level1" | "level2" | "level3" | "level4";
  created_at: Date;
  updated_at: Date;
}

export interface Channel {
  id: number;
  level: "level1" | "level2" | "level3" | "level4";
  channel_id: string;
  channel_name: string;
  price_cents: number;
  duration_days: number;
  description?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Payment {
  id: number;
  user_id: number;
  paymob_order_id: string;
  paymob_transaction_id?: string;
  amount_cents: number;
  currency: string;
  status: "pending" | "success" | "failed" | "refunded";
  payment_method?: string;
  level: "level1" | "level2" | "level3" | "level4";
  created_at: Date;
  updated_at: Date;
}

export interface Subscription {
  id: number;
  user_id: number;
  payment_id: number;
  level: "level1" | "level2" | "level3" | "level4";
  channel_id: string;
  status: "active" | "expired" | "cancelled";
  start_date: Date;
  end_date: Date;
  invite_link?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Admin {
  id: number;
  username: string;
  password_hash: string;
  full_name?: string;
  role: "super_admin" | "admin";
  is_active: boolean;
  last_login?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface AuditLog {
  id: number;
  admin_id?: number;
  user_id?: number;
  action: string;
  entity_type: string;
  entity_id?: number;
  details?: string;
  ip_address?: string;
  created_at: Date;
}

export interface TelegramUserState {
  step: "awaiting_level" | "awaiting_name" | "awaiting_phone" | "awaiting_payment";
  selected_level?: "level1" | "level2" | "level3" | "level4";
  name?: string;
  phone?: string;
}

export interface PaymobAuthResponse {
  token: string;
}

export interface PaymobOrderResponse {
  id: number;
  token: string;
}

export interface PaymobPaymentKeyResponse {
  token: string;
}
