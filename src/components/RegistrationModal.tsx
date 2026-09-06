import { motion } from 'framer-motion'
import { useState, type FormEvent } from 'react'
import { useGameStore } from '../store/useGameStore'

export function RegistrationModal() {
  const dismiss = useGameStore((s) => s.dismissRegistrationModal)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [saved, setSaved] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setSaved(true)
    window.setTimeout(() => dismiss(), 700)
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-5 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-title"
        initial={{ y: 28, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 16, opacity: 0, scale: 0.98 }}
        className="w-full max-w-md rounded-[28px] border border-amber-300/25 bg-zinc-950/95 p-6 shadow-[0_0_60px_rgba(251,191,36,0.12)]"
      >
        <p className="text-[11px] uppercase tracking-[0.28em] text-amber-200">Rank unlocked</p>
        <h3 id="register-title" className="mt-2 font-display text-3xl text-white">
          You've reached Level 2. Create a free account to save your rank and unlock multiplayer.
        </h3>
        <form className="mt-6 space-y-3" onSubmit={submit}>
          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-cyan-300/50"
              placeholder="you@arena.dev"
            />
          </label>
          <label className="block text-xs uppercase tracking-[0.18em] text-zinc-500">
            Password
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-cyan-300/50"
              placeholder="At least 6 characters"
            />
          </label>
          <p className="text-[11px] text-zinc-500">UI only — no account is created yet.</p>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 rounded-2xl border border-cyan-300/40 bg-cyan-400/15 py-3 text-sm font-semibold text-cyan-100"
            >
              {saved ? 'Saved locally' : 'Create account'}
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="flex-1 rounded-2xl border border-white/10 bg-white/5 py-3 text-sm font-semibold text-zinc-300"
            >
              Maybe later
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}
