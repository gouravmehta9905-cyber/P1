'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_MENU_ITEMS,
  DEFAULT_TABLES,
  MenuItemData,
  OrderItemPayload,
  TableItem,
  fetchMenuData,
  fetchTablesData,
  submitOrderData,
} from '@/lib/robmsApi';

export default function MenuPage() {
  const router = useRouter();
  const [menu, setMenu] = useState<MenuItemData[]>(DEFAULT_MENU_ITEMS);
  const [cart, setCart] = useState<OrderItemPayload[]>([]);
  const [tables, setTables] = useState<TableItem[]>(DEFAULT_TABLES);
  const [tableId, setTableId] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let paramTableId: string | null = null;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      paramTableId = params.get('tableId');
    }
    if (paramTableId && !Number.isNaN(Number(paramTableId))) {
      setTableId(Number(paramTableId));
    }

    fetchMenuData().then(({ menu: fetchedMenu }) => {
      if (fetchedMenu.length > 0) {
        setMenu(fetchedMenu);
      }
    });

    fetchTablesData().then(({ tables: fetchedTables }) => {
      if (fetchedTables.length > 0) {
        setTables(fetchedTables);
        if (paramTableId && !Number.isNaN(Number(paramTableId))) {
          setTableId(Number(paramTableId));
        } else {
          setTableId(fetchedTables[0].id);
        }
      }
    });
  }, []);

  const categories = ['All', ...Array.from(new Set(menu.map((item) => item.category)))];
  const visibleMenu =
    selectedCategory === 'All'
      ? menu
      : menu.filter((item) => item.category === selectedCategory);

  const addToCart = (item: MenuItemData) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.menuItem.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.menuItem.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          menuItem: item,
          quantity: 1,
          specialInstructions: '',
          priceAtOrderTime: item.price,
        },
      ];
    });
  };

  const updateQuantity = (menuItemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.menuItem.id === menuItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const submitOrder = async () => {
    if (cart.length === 0) return;
    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const { order } = await submitOrderData(tableId, cart);
      setCart([]);
      setStatusMessage({
        type: 'success',
        text: `Order #${order.id} sent to kitchen! Table is now occupied. Opening Floor Map...`,
      });
      setTimeout(() => {
        router.push('/dashboard');
      }, 900);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Failed to submit order. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const total = cart.reduce(
    (sum, item) => sum + Number(item.priceAtOrderTime) * Number(item.quantity),
    0
  );

  return (
    <div className="min-h-screen bg-background p-6 md:p-8 flex flex-col lg:flex-row gap-8">
      <div className="flex-1">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-white">Digital Menu</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Select items for your table and send the order straight to the kitchen.
            </p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-200 hover:bg-white/10 transition"
          >
            Back to Floor Map
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                selectedCategory === category
                  ? 'bg-primary text-white shadow-[0_0_15px_rgba(59,130,246,0.4)]'
                  : 'border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleMenu.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-white/5 p-5 flex items-center justify-between gap-4 hover:border-white/20 transition"
            >
              <div>
                <p className="text-xs uppercase tracking-wider text-gray-400">{item.category}</p>
                <h2 className="text-xl font-semibold text-white mt-0.5">{item.name}</h2>
                <p className="text-emerald-300 font-medium mt-1">₹{Number(item.price).toFixed(2)}</p>
              </div>
              <button
                onClick={() => addToCart(item)}
                className="rounded-xl bg-primary hover:bg-primary/90 px-4 py-2 text-white font-bold transition"
              >
                + Add
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="w-full lg:w-96 glass-card p-6 flex flex-col lg:h-[90vh] lg:sticky lg:top-8">
        <h2 className="text-2xl font-bold text-white mb-6">Current Order</h2>

        <div className="mb-6">
          <label className="text-sm text-gray-400">Select Table</label>
          <select
            className="w-full mt-1 bg-background border border-white/10 rounded-lg p-3 text-white"
            value={tableId}
            onChange={(e) => setTableId(Number(e.target.value))}
          >
            {tables.map((table) => (
              <option key={table.id} value={table.id}>
                {table.name} - {table.status}
              </option>
            ))}
          </select>
        </div>

        {statusMessage && (
          <div
            className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
              statusMessage.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-red-500/40 bg-red-500/15 text-red-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-4">
          {cart.map((item) => (
            <div
              key={item.menuItem.id}
              className="flex items-center justify-between gap-3 text-white border-b border-white/5 pb-3"
            >
              <div>
                <p className="font-semibold">{item.menuItem.name}</p>
                <p className="text-xs text-gray-400">
                  ₹{Number(item.priceAtOrderTime).toFixed(2)} each
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateQuantity(item.menuItem.id, -1)}
                  className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold"
                >
                  -
                </button>
                <span className="w-5 text-center font-semibold">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.menuItem.id, 1)}
                  className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold"
                >
                  +
                </button>
                <span className="w-20 text-right font-semibold">
                  ₹{(Number(item.priceAtOrderTime) * Number(item.quantity)).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
          {cart.length === 0 && <p className="text-gray-500 text-center mt-10">Cart is empty</p>}
        </div>

        <div className="border-t border-white/10 pt-4 mt-4">
          <div className="flex justify-between text-xl font-bold text-white mb-6">
            <span>Total</span>
            <span>₹{total.toFixed(2)}</span>
          </div>
          <button
            onClick={submitOrder}
            disabled={cart.length === 0 || isSubmitting}
            className="w-full py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl disabled:opacity-50 transition"
          >
            {isSubmitting ? 'Sending...' : 'Send to Kitchen'}
          </button>
        </div>
      </div>
    </div>
  );
}
