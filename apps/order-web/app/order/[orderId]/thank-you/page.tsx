'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCartStore } from '@/store/useCartStore';
import { useLastOrderStore } from '@/store/useLastOrderStore';
import { selectCounterOrdering, useSessionStore } from '@/store/useSessionStore';

// Bridge screen between checkout and the tracker — shows the checkmark
// animation + order number for a beat, then auto-advances. Only ever meant
// to be seen right after checkout: a cold visit (refresh, shared link,
// someone else opening it) has no matching lastOrder snapshot, so it skips
// straight to the tracker with no animation, no flash.
//
// Counter ordering (staff ordering for customers on a shared device) stays
// here instead: the tracker is no use to staff, and its "Nueva orden" opens a
// new tab per order. "Nueva orden" here returns to the menu in this same tab,
// so the session (and the skipped Welcome screen) carries over.
export default function ThankYouPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const router = useRouter();
  const clearCart = useCartStore((s) => s.clearCart);
  const lastOrder = useLastOrderStore();
  const isFreshOrder = lastOrder.orderId === orderId;
  const counterOrdering = useSessionStore(selectCounterOrdering);
  const tableToken = useSessionStore((s) => s.tableToken);
  const slug = useSessionStore((s) => s.slug);
  const menuHref = tableToken ? `/t/${tableToken}` : `/r/${slug}`;

  useEffect(() => {
    if (!isFreshOrder) {
      router.replace(`/order/${orderId}`);
      return;
    }
    clearCart();
    if (counterOrdering) return;
    // 2s: the checkmark draw finishes at ~830ms (80ms fade-up delay + 350ms
    // stroke delay + 400ms draw), so this still leaves ~1.2s to read the order
    // number before the tracker takes over.
    const timer = setTimeout(() => router.replace(`/order/${orderId}`), 2000);
    return () => clearTimeout(timer);
  }, [isFreshOrder, orderId, router, clearCart, counterOrdering]);

  if (!isFreshOrder) return null;

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-[#060e1d] px-6 text-center">
      <div className="absolute inset-x-0 top-0 h-1 bg-primary" />

      <div className="fade-up-item flex flex-col items-center gap-6" style={{ animationDelay: '80ms' }}>
        <svg width="88" height="88" viewBox="0 0 88 88" fill="none" className="check-circle">
          <circle cx="44" cy="44" r="42" fill="#ccff00" fillOpacity="0.12" stroke="#ccff00" strokeWidth="2" />
          <path
            d="M28 45L39 56L60 33"
            stroke="#ccff00"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="check-path"
          />
        </svg>

        <div className="flex flex-col items-center gap-1">
          <p className="font-heading text-lg font-bold text-white">
            {lastOrder.customerName ? `¡Gracias, ${lastOrder.customerName}!` : '¡Pedido confirmado!'}
          </p>
          <p className="font-body text-sm text-white/60">Ya recibimos tu pedido.</p>
        </div>
      </div>

      <div className="fade-up-item flex flex-col items-center gap-1" style={{ animationDelay: '220ms' }}>
        <p className="font-body text-xs uppercase tracking-[0.25em] text-white/50">Orden</p>
        <p className="font-heading text-6xl font-black tracking-tight text-primary">#{lastOrder.orderNumber}</p>
      </div>

      {counterOrdering && (
        <button
          onClick={() => router.replace(menuHref)}
          className="fade-up-item flex w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 font-body text-base font-bold text-on-primary shadow-[0_4px_20px_-6px_rgba(204,255,0,0.5)] transition active:scale-[0.98]"
          style={{ animationDelay: '360ms' }}
        >
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Nueva orden
        </button>
      )}

      <p className="absolute bottom-8 font-body font-bold text-xs tracking-[-0.02em] text-white/50">
        powered by <span className="font-heading font-bold tracking-[-0.036em] text-primary">kiki</span>
      </p>
    </div>
  );
}
