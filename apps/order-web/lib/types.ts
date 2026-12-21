// Mirrors apps/kiosk/src/data/types.ts — same shapes, same ordering
// capabilities, adapted for the web checkout (payment method).

export type Translatable = { es: string; en: string };

export interface Category {
  id: string;
  name: Translatable | string;
  slug: string;
  icon: string;
  sortOrder: number;
}

export interface CustomizationOption {
  id: string;
  name: Translatable | string;
  priceModifier: number; // cents
}

// When a group's allowed selection count depends on the option chosen in
// another ("driver") group. Effective max = byOption[selected driver option]
// ?? defaultMax, capped by the group's own maxSelections.
export interface SelectionRule {
  driverGroupId: string;
  byOption: Record<string, number>; // driver optionId -> max selections
  defaultMax: number;
}

export interface CustomizationGroup {
  id: string;
  name: Translatable | string;
  required: boolean;
  maxSelections: number; // static ceiling; 1 = radio, >1 = checkbox
  options: CustomizationOption[];
  selectionRule?: SelectionRule | null;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: Translatable | string;
  description: Translatable | string;
  price: number; // base price in cents
  image: string;
  available: boolean;
  popular: boolean;
  customizations: CustomizationGroup[];
}

export interface CartItem {
  id: string; // unique cart line id
  menuItem: MenuItem;
  quantity: number;
  selectedCustomizations: Record<string, string[]>; // groupId -> optionId[]
  lineTotal: number; // cents
  restaurantId: string;
  restaurantName: string;
}

export type OrderType = 'dine-in' | 'takeaway';
export type PaymentMethod = 'yappy' | 'cash_on_delivery' | 'card_on_delivery';

export interface RestaurantSummary {
  id: string;
  slug: string;
  name: string;
  isOpen: boolean;
  taxRate: number;
  currency?: string;
  logoUrl?: string | null;
  welcomeBgUrl?: string | null;
  slogan?: string | null;
  // Staff take orders at the counter (058_counter_ordering): phone optional,
  // confirmation returns to the menu. Standalone restaurants only.
  counterOrdering?: boolean;
}

export interface FoodCourtSummary {
  id: string;
  slug: string;
  name: string;
  address: string | null;
  welcomeBgUrl?: string | null;
  slogan?: string | null;
}

// A zone/table QR destination — Palco #1, Palco #2, Sala VIP, or a regular
// single-restaurant table. Listed alongside the resolved one so the customer
// can correct it at checkout if a QR card got moved to the wrong spot.
export interface ZoneSummary {
  id: string;
  label: string;
  allowsManualNumber: boolean;
}

export type StorefrontData =
  | { type: 'restaurant'; restaurant: RestaurantSummary; tableId: string | null; tableLabel: string | null; tableAllowsManualNumber: boolean; zones: ZoneSummary[] }
  | { type: 'food_court'; foodCourt: FoodCourtSummary; restaurants: RestaurantSummary[]; tableId: string | null; tableLabel: string | null; tableAllowsManualNumber: boolean; zones: ZoneSummary[] }
  | { type: 'error'; error: string };

export interface OrderStatusSubOrder {
  restaurant_name: string;
  status: 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  cancellation_reason: string | null;
  subtotal: number; // cents
  tax: number; // cents
  total: number; // cents
  items: { name: string; quantity: number; item_price: number; line_total: number; customizations: string[] | null }[];
}

export interface OrderStatusResult {
  order_number: number;
  status: 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  order_type: OrderType;
  table_label: string | null;
  table_number: string | null;
  payment_method: PaymentMethod | null;
  payment_status: 'pending' | 'paid' | 'failed';
  created_at: string;
  subtotal: number; // cents
  tax: number; // cents
  total: number; // cents
  sub_orders: OrderStatusSubOrder[];
}
