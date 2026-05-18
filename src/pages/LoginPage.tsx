import { useState } from 'react'
import { api } from '../services/api'

interface Props {
  onLogin: (token: string) => void
}

export function LoginPage({ onLogin }: Props) {
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!phone.trim() || !password.trim()) { setError('Nomor HP dan password wajib diisi.'); return }
    setLoading(true); setError('')
    try {
      const res = await api.post<{ token: string; user: unknown }>('/auth/login', { phone, password }) as any
      if (res.user?.role !== 'admin') { setError('Akses ditolak. Hanya admin yang dapat masuk.'); return }
      localStorage.setItem('admin-user', JSON.stringify(res.user))
      onLogin(res.token)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login gagal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#F0FDFA' }}>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-4 shadow-lg bg-white p-2">
            <img src="/jeep-logo.png" alt="Ngejeep" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-3xl font-black text-gray-800">Ngejeep</h1>
          <p className="text-gray-500 mt-1">Admin Dashboard &middot; Keliling Kota Solo</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Masuk ke Dashboard</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-2">Nomor HP Admin</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full text-white font-bold py-3 rounded-xl transition-opacity"
              style={{ backgroundColor: '#0D9488', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-6 text-xs text-center text-gray-400">
            Default: 081111111111 / admin123
          </p>
        </div>
      </div>
    </div>
  )
}
