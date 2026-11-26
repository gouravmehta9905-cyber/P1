import axios from 'axios';

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:8080';

const REQUEST_TIMEOUT_MS = API_BASE.includes('localhost') ? 2500 : 8000;
const DEMO_STORAGE_KEY = 'robms_demo_state_v1';
export const DEMO_EVENT = 'robms-demo-updated';

export interface TableItem {
  id: number;
  name: string;
  status: string;
  capacity: number;
  currentBillAmount: number;
}

export interface MenuItemData {
  id: number;
  name: string;
  category: string;
  description?: string;
  price: number;
  available?: boolean;
}

export interface OrderItemPayload {
  id?: number;
  menuItem: MenuItemData;
  quantity: number;
  specialInstructions?: string;
  priceAtOrderTime: number;
}

export interface OrderData {
  id: number;
  table: TableItem;
  status: string;
  orderTime?: string;
  items: OrderItemPayload[];
  totalAmount: number;
}

export interface BillData {
  sub: number;
  taxAmount: number;
  grandTotal: number;
  orders: OrderData[];
}

export const DEFAULT_TABLES: TableItem[] = [
  { id: 1, name: 'Table 1', status: 'available', capacity: 4, currentBillAmount: 0 },
  { id: 2, name: 'Table 2', status: 'available', capacity: 4, currentBillAmount: 0 },
  { id: 3, name: 'Table 3', status: 'available', capacity: 6, currentBillAmount: 0 },
  { id: 4, name: 'Table 4', status: 'available', capacity: 2, currentBillAmount: 0 },
  { id: 5, name: 'Table 5', status: 'available', capacity: 4, currentBillAmount: 0 },
  { id: 6, name: 'Table 6', status: 'available', capacity: 8, currentBillAmount: 0 },
  { id: 7, name: 'Table 7', status: 'available', capacity: 2, currentBillAmount: 0 },
  { id: 8, name: 'Table 8', status: 'available', capacity: 4, currentBillAmount: 0 },
  { id: 9, name: 'Table 9', status: 'available', capacity: 6, currentBillAmount: 0 },
  { id: 10, name: 'Table 10', status: 'available', capacity: 4, currentBillAmount: 0 },
  { id: 11, name: 'Table 11', status: 'available', capacity: 2, currentBillAmount: 0 },
  { id: 12, name: 'Table 12', status: 'available', capacity: 10, currentBillAmount: 0 },
];

export const DEFAULT_MENU_ITEMS: MenuItemData[] = [
  { id: 1, name: 'Coca Cola', price: 203.59, category: 'Beverages', available: true },
  { id: 2, name: 'Fanta', price: 203.59, category: 'Beverages', available: true },
  { id: 3, name: 'Cola', price: 203.59, category: 'Beverages', available: true },
  { id: 4, name: 'Lemon Soda', price: 204.2, category: 'Beverages', available: true },
  { id: 5, name: 'Ice Coffee', price: 208.39, category: 'Beverages', available: true },
  { id: 6, name: 'Cold Tea', price: 203.59, category: 'Beverages', available: true },
  { id: 7, name: 'Oreo Shake', price: 210.79, category: 'Beverages', available: true },
  { id: 8, name: 'Fried Rice', price: 223.99, category: 'Main Course', available: true },
  { id: 9, name: 'Jeera Rice', price: 220.39, category: 'Main Course', available: true },
  { id: 10, name: 'Veg Rice', price: 219.19, category: 'Main Course', available: true },
  { id: 11, name: 'Butter Roti', price: 205.99, category: 'Main Course', available: true },
  { id: 12, name: 'Naan', price: 207.19, category: 'Main Course', available: true },
  { id: 13, name: 'Garlic Naan', price: 209.59, category: 'Main Course', available: true },
  { id: 14, name: 'Paneer Butter Masala', price: 226.39, category: 'Main Course', available: true },
  { id: 15, name: 'Chicken Curry', price: 227.59, category: 'Main Course', available: true },
  { id: 16, name: 'Dal Fry', price: 220.39, category: 'Main Course', available: true },
  { id: 17, name: 'French Fries', price: 205.99, category: 'Snacks', available: true },
  { id: 18, name: 'Burger', price: 217.99, category: 'Snacks', available: true },
  { id: 19, name: 'Sandwich', price: 216.79, category: 'Snacks', available: true },
  { id: 20, name: 'Ice Cream', price: 208.39, category: 'Desserts', available: true },
  { id: 21, name: 'Brownie', price: 211.99, category: 'Desserts', available: true },
  { id: 22, name: 'Gulab Jamun', price: 210.79, category: 'Desserts', available: true },
];

interface DemoState {
  tables: TableItem[];
  orders: OrderData[];
  nextOrderId: number;
}

function createInitialDemoState(): DemoState {
  return {
    tables: DEFAULT_TABLES.map((t) => ({ ...t })),
    orders: [],
    nextOrderId: 1,
  };
}

function loadDemoState(): DemoState {
  if (typeof window === 'undefined') {
    return createInitialDemoState();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoState();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as DemoState;
    if (!Array.isArray(parsed.tables) || parsed.tables.length === 0) {
      const initial = createInitialDemoState();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return {
      tables: parsed.tables,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      nextOrderId: typeof parsed.nextOrderId === 'number' ? parsed.nextOrderId : 1,
    };
  } catch {
    return createInitialDemoState();
  }
}

function saveDemoState(state: DemoState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(DEMO_EVENT));
  } catch {
    // Ignore storage quota issues
  }
}

function isBackendReachableError(error: unknown): boolean {
  if (axios.isAxiosError(error)) {
    return !error.response || error.response.status >= 500;
  }
  return true;
}

export async function fetchTablesData(): Promise<{ tables: TableItem[]; isLive: boolean }> {
  try {
    const res = await axios.get(`${API_BASE}/api/tables`, { timeout: REQUEST_TIMEOUT_MS });
    if (Array.isArray(res.data) && res.data.length > 0) {
      return { tables: res.data, isLive: true };
    }
  } catch {
    // Fall back to demo state when backend is unavailable
  }
  return { tables: loadDemoState().tables, isLive: false };
}

export async function fetchMenuData(): Promise<{ menu: MenuItemData[]; isLive: boolean }> {
  try {
    const res = await axios.get(`${API_BASE}/api/menu/available`, { timeout: REQUEST_TIMEOUT_MS });
    if (Array.isArray(res.data) && res.data.length > 0) {
      return { menu: res.data, isLive: true };
    }
  } catch {
    // Fall back to default menu when backend is unavailable
  }
  return { menu: DEFAULT_MENU_ITEMS, isLive: false };
}

export async function fetchActiveOrdersData(): Promise<{ orders: OrderData[]; isLive: boolean }> {
  try {
    const res = await axios.get(`${API_BASE}/api/orders/active`, { timeout: REQUEST_TIMEOUT_MS });
    if (Array.isArray(res.data)) {
      return { orders: res.data, isLive: true };
    }
  } catch {
    // Fall back to demo orders when backend is unavailable
  }
  const active = loadDemoState().orders.filter(
    (o) => o.status !== 'billed' && o.status !== 'cancelled'
  );
  return { orders: active, isLive: false };
}

export async function submitOrderData(
  tableId: number,
  items: OrderItemPayload[]
): Promise<{ order: OrderData; isLive: boolean }> {
  try {
    const res = await axios.post(
      `${API_BASE}/api/orders`,
      { table: { id: tableId }, items },
      { timeout: REQUEST_TIMEOUT_MS }
    );
    return { order: res.data, isLive: true };
  } catch (err) {
    if (!isBackendReachableError(err)) {
      throw err;
    }
  }

  const state = loadDemoState();
  const table =
    state.tables.find((t) => t.id === tableId) ||
    { id: tableId, name: `Table ${tableId}`, status: 'available', capacity: 4, currentBillAmount: 0 };

  const totalAmount = items.reduce(
    (sum, item) => sum + Number(item.priceAtOrderTime) * Number(item.quantity),
    0
  );

  table.status = 'occupied';
  table.currentBillAmount = Number(table.currentBillAmount || 0) + totalAmount;
  if (!state.tables.some((t) => t.id === tableId)) {
    state.tables.push(table);
  }

  const newOrder: OrderData = {
    id: state.nextOrderId++,
    table: { ...table },
    status: 'pending',
    orderTime: new Date().toISOString(),
    items,
    totalAmount,
  };

  state.orders.push(newOrder);
  saveDemoState(state);
  return { order: newOrder, isLive: false };
}

export async function updateOrderStatusData(
  orderId: number,
  status: string
): Promise<{ order: OrderData | null; isLive: boolean }> {
  try {
    const res = await axios.put(
      `${API_BASE}/api/orders/${orderId}/status?status=${encodeURIComponent(status)}`,
      null,
      { timeout: REQUEST_TIMEOUT_MS }
    );
    return { order: res.data, isLive: true };
  } catch (err) {
    if (!isBackendReachableError(err)) {
      throw err;
    }
  }

  const state = loadDemoState();
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) {
    return { order: null, isLive: false };
  }

  order.status = status;

  if ((status === 'billed' || status === 'cancelled') && order.table) {
    const table = state.tables.find((t) => t.id === order.table.id);
    if (table) {
      const remaining = state.orders.filter(
        (o) => o.table?.id === table.id && o.status !== 'billed' && o.status !== 'cancelled'
      );
      if (remaining.length === 0) {
        table.status = 'available';
        table.currentBillAmount = 0;
      } else {
        table.currentBillAmount = remaining.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      }
      order.table = { ...table };
    }
  }

  saveDemoState(state);
  return { order, isLive: false };
}

export async function fetchBillForTableData(
  tableId: number
): Promise<{ bill: BillData | null; isLive: boolean }> {
  try {
    const res = await axios.get(`${API_BASE}/api/billing/table/${tableId}`, {
      timeout: REQUEST_TIMEOUT_MS,
    });
    return { bill: res.data, isLive: true };
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      return { bill: null, isLive: true };
    }
    if (!isBackendReachableError(err)) {
      throw err;
    }
  }

  const state = loadDemoState();
  const unbilled = state.orders.filter(
    (o) => o.table?.id === tableId && o.status !== 'billed' && o.status !== 'cancelled'
  );
  if (unbilled.length === 0) {
    return { bill: null, isLive: false };
  }

  const sub = unbilled.reduce(
    (sum, o) =>
      sum +
      o.items.reduce(
        (itemSum, item) => itemSum + Number(item.priceAtOrderTime) * Number(item.quantity),
        0
      ),
    0
  );
  const taxAmount = sub * 0.05;
  const grandTotal = sub + taxAmount;

  return {
    bill: { sub, taxAmount, grandTotal, orders: unbilled },
    isLive: false,
  };
}

export async function checkoutTableData(tableId: number): Promise<{ isLive: boolean }> {
  try {
    await axios.post(`${API_BASE}/api/billing/checkout/${tableId}`, null, {
      timeout: REQUEST_TIMEOUT_MS,
    });
    return { isLive: true };
  } catch (err) {
    if (!isBackendReachableError(err)) {
      throw err;
    }
  }

  const state = loadDemoState();
  state.orders.forEach((order) => {
    if (order.table?.id === tableId && order.status !== 'billed' && order.status !== 'cancelled') {
      order.status = 'billed';
    }
  });
  const table = state.tables.find((t) => t.id === tableId);
  if (table) {
    table.status = 'available';
    table.currentBillAmount = 0;
  }

  saveDemoState(state);
  return { isLive: false };
}
