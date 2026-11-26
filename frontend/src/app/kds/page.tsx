'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import {
  API_BASE,
  DEMO_EVENT,
  OrderData,
  fetchActiveOrdersData,
  updateOrderStatusData,
} from '@/lib/robmsApi';

if (typeof window !== 'undefined') {
  (window as unknown as { global: Window }).global = window;
}

export default function KitchenDisplaySystem() {
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const clientRef = useRef<Client | null>(null);

  const loadOrders = useCallback(async () => {
    const { orders: activeOrders, isLive: live } = await fetchActiveOrdersData();
    setOrders(activeOrders);
    setIsLive(live);
  }, []);

  useEffect(() => {
    loadOrders();

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_BASE}/ws`),
      reconnectDelay: 5000,
      onConnect: () => {
        setIsConnected(true);
        client.subscribe('/topic/orders', (message) => {
          const updatedOrder = JSON.parse(message.body) as OrderData;
          setOrders((prev) => {
            const exists = prev.find((o) => o.id === updatedOrder.id);
            if (exists) {
              if (updatedOrder.status === 'billed' || updatedOrder.status === 'cancelled') {
                return prev.filter((o) => o.id !== updatedOrder.id);
              }
              return prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o));
            }
            if (updatedOrder.status !== 'billed' && updatedOrder.status !== 'cancelled') {
              return [...prev, updatedOrder];
            }
            return prev;
          });
        });
      },
      onStompError: (frame) => {
        console.error('Broker reported error: ' + frame.headers['message']);
        setIsConnected(false);
      },
      onWebSocketClose: () => {
        setIsConnected(false);
      },
    });

    client.activate();
    clientRef.current = client;

    const handleSync = () => {
      loadOrders();
    };
    window.addEventListener(DEMO_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);

    const interval = setInterval(loadOrders, 8000);
    return () => {
      clearInterval(interval);
      window.removeEventListener(DEMO_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
      client.deactivate();
    };
  }, [loadOrders]);

  const updateStatus = async (id: number, newStatus: string) => {
    try {
      const { order } = await updateOrderStatusData(id, newStatus);
      if (order) {
        setOrders((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: order.status } : item))
        );
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6 md:p-8">
      <header className="flex flex-wrap justify-between items-center gap-4 mb-10 border-b border-white/10 pb-6">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight text-gradient">
            Kitchen Display System
          </h1>
          <p className="text-muted-foreground">
            Tap when food is preparing or prepared to update the Floor Map immediately.
          </p>
        </div>
        <div className="flex gap-3">
          <div
            className={`px-4 py-2 rounded-lg border flex items-center gap-2 text-sm font-semibold ${
              isConnected
                ? 'bg-green-500/20 text-green-400 border-green-500/50'
                : isLive
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/50'
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-500 animate-pulse' : 'bg-amber-400'
              }`}
            />
            {isConnected ? 'WebSocket Connected' : isLive ? 'Polling Active' : 'Local Demo Sync'}
          </div>
        </div>
      </header>

      {orders.length === 0 ? (
        <div className="flex items-center justify-center h-[50vh] text-muted-foreground text-xl">
          No active orders in the queue.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {orders.map((order) => (
            <div key={order.id} className="glass-card p-6 flex flex-col h-full">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-white">Order #{order.id}</h3>
                  <p className="text-primary font-medium capitalize">
                    {order.table?.name || 'Table'} • {order.status === 'ready' ? 'Food Ready' : order.status}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                    order.status === 'ready'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : order.status === 'preparing'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  {order.status === 'ready' ? 'Food Ready' : order.status}
                </span>
              </div>

              <div className="flex-grow space-y-4 mb-8">
                {order.items?.map((item, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold text-lg text-white">
                        {item.quantity}x {item.menuItem?.name || 'Item'}
                      </span>
                    </div>
                    {item.specialInstructions && (
                      <p className="text-sm text-red-400 bg-red-400/10 px-3 py-1 rounded-md inline-block">
                        Note: {item.specialInstructions}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 mt-auto pt-4 border-t border-white/10">
                {order.status === 'pending' && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => updateStatus(order.id, 'preparing')}
                      className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)]"
                    >
                      Start Preparing
                    </button>
                    <button
                      onClick={() => updateStatus(order.id, 'ready')}
                      className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(5,150,105,0.4)]"
                    >
                      Food Prepared
                    </button>
                  </div>
                )}

                {order.status === 'preparing' && (
                  <button
                    onClick={() => updateStatus(order.id, 'ready')}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(5,150,105,0.4)]"
                  >
                    Food Prepared (Mark Ready)
                  </button>
                )}

                {order.status === 'ready' && (
                  <button
                    disabled
                    className="w-full py-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold rounded-xl cursor-default"
                  >
                    Food Ready • Waiting for Billing
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
