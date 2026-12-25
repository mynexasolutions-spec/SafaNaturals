'use client'

import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { saveOrderEmails, sendTestOrderEmail, type EmailSettingsState } from '@/actions/admin/emailSettings'

const BUTTON = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50'

export function OrderEmailsForm({ initialEmails }: { initialEmails: string[] }) {
  const [saved, setSaved] = useState(initialEmails.join(', '))
  const [value, setValue] = useState(saved)
  const [state, setState] = useState<EmailSettingsState>({})
  const [running, setRunning] = useState<'save' | 'test' | null>(null)
  const [pending, startTransition] = useTransition()

  const run = (kind: 'save' | 'test', action: () => Promise<EmailSettingsState>) => {
    setState({})
    setRunning(kind)
    startTransition(async () => {
      const result = await action()
      setState(result)
      if (result.emails) {
        setSaved(result.emails.join(', '))
        setValue(result.emails.join(', '))
      }
    })
  }

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    run('save', () => saveOrderEmails({}, formData))
  }

  const spinner = (kind: 'save' | 'test') => pending && running === kind && <Loader2 className="h-4 w-4 animate-spin" />

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
      <label className="block text-sm font-semibold text-stone-700">
        Send new orders to
        <input
          type="text"
          inputMode="email"
          autoComplete="email"
          name="emails"
          required
          maxLength={1300}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-base font-normal text-stone-900 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/30"
        />
      </label>
      <p className="text-sm text-stone-600">
        For more than one address, put a comma between them (up to 5). Your admin login does not change.
      </p>
      {state.error && <p role="alert" className="break-words rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="break-words rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{state.success}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className={`${BUTTON} bg-stone-900 text-white hover:bg-stone-800`}>
          {spinner('save')}
          Save
        </button>
        <button
          type="button"
          disabled={pending || value.trim() !== saved}
          title={value.trim() !== saved ? 'Save first' : undefined}
          onClick={() => run('test', sendTestOrderEmail)}
          className={`${BUTTON} border border-stone-200 bg-white text-stone-700 hover:bg-stone-50`}
        >
          {spinner('test')}
          Send test email
        </button>
      </div>
    </form>
  )
}
