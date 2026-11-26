'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BillData,
  DEFAULT_TABLES,
  DEMO_EVENT,
  TableItem,
  checkoutTableData,
  fetchBillForTableData,
  fetchTablesData,
} from '@/lib/robmsApi';

export default function BillingPage() {
  const [tables, setTables] = useState<TableItem[]>(DEFAULT_TABLES);
  const [tableId, setTableId] = useState<number>(1);
  const [bill, setBill] = useState<BillData | null>(null);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  const loadBill = useCallback(async (targetTableId: number) => {
    setLoading(true);
    try {
      const { bill: fetchedBill } = await fetchBillForTableData(targetTableId);
      setBill(fetchedBill);
      if (!fetchedBill) {
        setMessage({
          type: 'info',
          text: `No active unbilled orders for Table ${targetTableId}.`,
        });
      } else {
        setMessage(null);
      }
    } catch {
      setBill(null);
      setMessage({
        type: 'error',
        text: 'Unable to load bill right now.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTables = useCallback(async () => {
    const { tables: fetchedTables } = await fetchTablesData();
    setTables(fetchedTables);
  }, []);

  useEffect(() => {
    let initialId = 1;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramId = params.get('tableId');
      if (paramId && !Number.isNaN(Number(paramId))) {
        initialId = Number(paramId);
      }
    }
    setTableId(initialId);
    loadTables();
    loadBill(initialId);

    const handleSync = () => {
      loadTables();
    };
    window.addEventListener(DEMO_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener(DEMO_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, [loadBill, loadTables]);

  const handleSelectTable = (id: number) => {
    setTableId(id);
    loadBill(id);
  };

  const processPayment = async () => {
    setProcessing(true);
    try {
      await checkoutTableData(tableId);
      const selectedTable = tables.find((t) => t.id === tableId);
      setBill(null);
      await loadTables();
      setMessage({
        type: 'success',
        text: `Payment processed! ${selectedTable?.name || `Table ${tableId}`} is now Available.`,
      });
    } catch {
      setMessage({
        type: 'error',
        text: 'Checkout failed. Please try again.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white text-gradient">Billing & Checkout</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Select any table below to view its bill and complete payment. Once billed, the table automatically becomes Available.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-8">
          {tables.map((t) => {
            const isSelected = t.id === tableId;
            const isOccupied = t.status?.toLowerCase() === 'occupied';
            return (
              <button
                key={t.id}
                onClick={() => handleSelectTable(t.id)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-primary bg-primary/20 shadow-[0_0_16px_rgba(59,130,246,0.3)]'
                    : isOccupied
                    ? 'border-red-400/40 bg-red-500/10 hover:bg-red-500/20'
                    : 'border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{t.name}</span>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                      isOccupied
                        ? 'bg-red-500/30 text-red-200'
                        : 'bg-emerald-500/30 text-emerald-200'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-gray-200">
                  ₹{Number(t.currentBillAmount || 0).toFixed(2)}
                </p>
              </button>
            );
          })}
        </div>

        <div className="glass-card p-6 md:p-8 w-full">
          <div className="flex flex-wrap gap-4 mb-6">
            <select
              className="flex-1 min-w-[200px] bg-background border border-white/10 rounded-lg p-4 text-white text-lg"
              value={tableId}
              onChange={(e) => handleSelectTable(Number(e.target.value))}
            >
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.status})
                </option>
              ))}
            </select>
            <button
              onClick={() => loadBill(tableId)}
              disabled={loading}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all disabled:opacity-50"
            >
              {loading ? 'Fetching...' : 'Fetch Bill'}
            </button>
          </div>

          {message && (
            <div
              className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
                message.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : message.type === 'error'
                  ? 'border-red-500/40 bg-red-500/15 text-red-200'
                  : 'border-white/10 bg-white/5 text-gray-300'
              }`}
            >
              {message.text}
            </div>
          )}

          {bill && (
            <div className="border border-white/10 rounded-xl p-6 bg-black/20">
              <h2 className="text-2xl font-bold text-white mb-6 text-center border-b border-white/10 pb-4">
                Invoice — Table {tableId}
              </h2>

              <div className="space-y-4 mb-8">
                {bill.orders.map((order) => (
                  <div key={order.id} className="space-y-2 border-b border-white/5 pb-3 last:border-0">
                    <p className="text-xs uppercase tracking-wider text-blue-300">
                      Order #{order.id} • {order.status}
                    </p>
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-gray-300">
                        <span>
                          {item.quantity}x {item.menuItem?.name || 'Item'}
                        </span>
                        <span>
                          ₹{(Number(item.priceAtOrderTime) * Number(item.quantity)).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="border-t border-white/10 pt-4 space-y-2">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span>₹{Number(bill.sub || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Tax (5%)</span>
                  <span>₹{Number(bill.taxAmount || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-2xl font-bold text-emerald-400 mt-4 pt-4 border-t border-white/10">
                  <span>Total Due</span>
                  <span>₹{Number(bill.grandTotal || 0).toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={processPayment}
                disabled={processing}
                className="w-full mt-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xl font-bold rounded-xl shadow-[0_0_20px_rgba(5,150,105,0.4)] disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Process Payment & Clear Table'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
