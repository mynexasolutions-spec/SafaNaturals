'use client'

import { useCart } from '@/contexts/CartContext'
import { ShoppingCart } from 'lucide-react'

export function CartCount() {
  const { itemCount } = useCart()

  return (
    <div className="lg:w-24 flex-shrink-0">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-line">
        <div className="flex items-center justify-between mb-3">
          <ShoppingCart className="w-5 h-5 text-gold-rich" />
          <span className="text-sm font-medium text-forest">Cart</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold text-gold-text" id="cart-item-count">{itemCount}</span>
          <span className="text-xs text-muted">items</span>
        </div>
      </div>
    </div>
  )
}