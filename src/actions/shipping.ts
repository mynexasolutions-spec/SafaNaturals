'use server'

import { loadContent, writeContent } from '@/lib/contentStore'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { isAdminAuthenticated, UNAUTHORIZED_ERROR } from '@/lib/adminAuth'
import { revalidatePath } from 'next/cache'

export type ShippingConfig = {
  free_shipping_threshold: number
  standard_shipping_cost: number
}

const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  free_shipping_threshold: 499,
  standard_shipping_cost: 90,
}

/**
 * Get current shipping configuration from database
 * Always returns valid numbers with graceful fallbacks
 */
export async function getShippingConfig(): Promise<ShippingConfig> {
  try {
    const parsed = (await loadContent()).shipping_config as Partial<ShippingConfig> | undefined

    if (parsed) {
      const threshold = Number(parsed.free_shipping_threshold)
      const shippingCost = Number(parsed.standard_shipping_cost)

      return {
        free_shipping_threshold: Number.isFinite(threshold) && threshold >= 0
          ? threshold
          : DEFAULT_SHIPPING_CONFIG.free_shipping_threshold,
        standard_shipping_cost: Number.isFinite(shippingCost) && shippingCost >= 0
          ? shippingCost
          : DEFAULT_SHIPPING_CONFIG.standard_shipping_cost,
      }
    }
  } catch (err) {
    if (isSupabaseConfigured) console.warn('Error reading shipping config, using default:', err)
  }

  return DEFAULT_SHIPPING_CONFIG
}

/**
 * Update shipping configuration (Admin Only)
 */
export async function updateShippingConfig(
  freeShippingThreshold: number,
  standardShippingCost: number
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!(await isAdminAuthenticated())) {
      return { success: false, error: UNAUTHORIZED_ERROR }
    }

    const threshold = Number(freeShippingThreshold)
    const shippingCost = Number(standardShippingCost)

    if (!Number.isFinite(threshold) || threshold < 0) {
      return { success: false, error: 'Free shipping threshold must be a non-negative number.' }
    }

    if (!Number.isFinite(shippingCost) || shippingCost < 0) {
      return { success: false, error: 'Standard shipping cost must be a non-negative number.' }
    }

    const payload: ShippingConfig = {
      free_shipping_threshold: Math.round(threshold),
      standard_shipping_cost: Math.round(shippingCost),
    }

    const { error } = await writeContent('shipping_config', payload)
    if (error) return { success: false, error }

    // Revalidate paths that use shipping calculations
    revalidatePath('/cart')
    revalidatePath('/checkout')
    revalidatePath('/admin/delivery-settings')
    revalidatePath('/admin/settings/shipping')
    revalidatePath('/', 'layout')

    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to update shipping settings.' }
  }
}
