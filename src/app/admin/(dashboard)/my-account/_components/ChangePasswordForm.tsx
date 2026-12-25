'use client'

import { useActionState } from 'react'
import { Loader2 } from 'lucide-react'
import { changeAdminPassword } from '@/actions/auth'

const FIELDS = [
  { name: 'current_password', label: 'Current password', autoComplete: 'current-password' },
  { name: 'new_password', label: 'New password (at least 10 characters)', autoComplete: 'new-password', minLength: 10 },
  { name: 'confirm_password', label: 'New password again', autoComplete: 'new-password', minLength: 10 },
]

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changeAdminPassword, {})

  return (
    <form action={action} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-stone-900">Change password</h2>
      {FIELDS.map(({ label, ...field }) => (
        <label key={field.name} className="block text-sm font-semibold text-stone-700">
          {label}
          <input
            type="password"
            required
            maxLength={200}
            {...field}
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-base text-stone-900 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/30"
          />
        </label>
      ))}
      {state.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state.success && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Password changed. Other devices have been signed out.</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-stone-900 px-6 text-sm font-bold text-white hover:bg-stone-800 disabled:opacity-50"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Change password
      </button>
    </form>
  )
}
