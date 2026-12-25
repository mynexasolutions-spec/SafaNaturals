'use client'

import { useT } from '@/contexts/SiteContext'
import { useState, useTransition } from 'react'
import { Save } from 'lucide-react'
import { updateProfile } from '@/actions/profile'

export function ProfileForm({
  initialFullName,
  initialPhone,
  email,
}: {
  initialFullName: string
  initialPhone: string
  email: string
}) {
  const tx = useT()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setMessage(null)
    const formData = new FormData(e.currentTarget)
    
    startTransition(async () => {
      const result = await updateProfile(formData)
      if (result.error) {
        setMessage({ type: 'error', text: result.error })
      } else {
        setMessage({ type: 'success', text: 'Profile updated successfully.' })
        setTimeout(() => setMessage(null), 3000)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
      {message && (
        <div className={`p-3.5 sm:p-4 rounded-[5px] text-xs sm:text-sm font-medium ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.text}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-xs font-bold text-forest uppercase tracking-wider">
          {tx('Email Address')}
        </label>
        <div className="mt-1.5">
          <input
            type="email"
            id="email"
            value={email}
            readOnly
            className="block w-full rounded-[5px] border border-line-strong bg-page py-2.5 px-3.5 text-body text-xs sm:text-sm font-medium cursor-not-allowed"
          />
          <p className="mt-1 text-xs text-muted">{tx('Registered email address (verified)')}</p>
        </div>
      </div>

      <div>
        <label htmlFor="full_name" className="block text-xs font-bold text-forest uppercase tracking-wider">
          {tx('Full Name')} <span className="text-gold-text">*</span>
        </label>
        <div className="mt-1.5">
          <input
            type="text"
            id="full_name"
            name="full_name"
            defaultValue={initialFullName}
            required
            autoComplete="name"
            className="block w-full rounded-[5px] border border-line-strong bg-white py-2.5 px-3.5 text-forest focus:outline-none focus:ring-2 focus:ring-leaf/30 focus:border-leaf text-xs sm:text-sm shadow-xs transition-all"
          />
        </div>
      </div>

      <div>
        <label htmlFor="phone" className="block text-xs font-bold text-forest uppercase tracking-wider">
          {tx('Phone Number')} <span className="text-gold-text">*</span>
        </label>
        <div className="mt-1.5">
          <input
            type="tel"
            id="phone"
            name="phone"
            defaultValue={initialPhone}
            required
            autoComplete="tel"
            placeholder={tx('10-digit mobile number')}
            className="block w-full rounded-[5px] border border-line-strong bg-white py-2.5 px-3.5 text-forest focus:outline-none focus:ring-2 focus:ring-leaf/30 focus:border-leaf text-xs sm:text-sm shadow-xs transition-all"
          />
        </div>
      </div>

      <div className="pt-3 sm:pt-4 border-t border-line flex sm:justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="w-full sm:w-auto inline-flex justify-center items-center gap-2 rounded-[5px] bg-gradient-to-r from-forest-soft to-forest hover:from-forest hover:to-leaf px-7 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-leaf/20 disabled:opacity-60 transition-all cursor-pointer active:scale-98"
        >
          {isPending ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-[5px] animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{tx('Save Changes')}</span>
        </button>
      </div>
    </form>
  )
}
