import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'
import { connectAdminSocket, disconnectAdminSocket } from '../services/socket'

interface Driver {
  id: string
  user: { name: string; phone: string }
  vehicleName: string
  vehiclePlate: string
  status: 'online' | 'offline' | 'busy'
  rating: number
  totalTrips: number
}

const STATUS_BADGE: Record<string, string> = {
  online: 'bg-teal-100 text-teal-700',
  offline: 'bg-gray-100 text-gray-600',
  busy: 'bg-amber-100 text-amber-700',
}
const STATUS_LABEL: Record<string, string> = { online: '● Online', offline: '● Offline', busy: '● Sibuk' }

export function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', password: '', vehicleName: '', vehiclePlate: '', qrisImageUrl: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadDrivers = useCallback(async () => {
    try {
      const res = await api.get<Driver[]>('/drivers')
      setDrivers(Array.isArray(res) ? res : [])
    } catch { /* silently */ }
  }, [])

  useEffect(() => {
    loadDrivers()
    const socket = connectAdminSocket()
    socket.on('driver:status-changed', () => loadDrivers())
    return () => {
      socket.off('driver:status-changed')
      disconnectAdminSocket()
    }
  }, [loadDrivers])

  async function addDriver(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError('')
    try {
      const payload: Record<string, string> = {
        name: form.name, phone: form.phone, password: form.password,
        vehicleName: form.vehicleName, vehiclePlate: form.vehiclePlate,
      }
      if (form.qrisImageUrl.trim()) payload.qrisImageUrl = form.qrisImageUrl.trim()
      await api.post('/drivers', payload)
      setShowModal(false)
      setForm({ name: '', phone: '', password: '', vehicleName: '', vehiclePlate: '', qrisImageUrl: '' })
      loadDrivers()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal tambah driver')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{drivers.length} driver terdaftar</p>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 text-sm font-bold text-white rounded-xl shadow transition-colors"
          style={{ backgroundColor: '#F59E0B' }}
        >
          + Tambah Driver
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Nama', 'No. HP', 'Kendaraan', 'Plat', 'Status', 'Rating', 'Trip'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {drivers.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Belum ada driver</td></tr>
              ) : drivers.map(d => (
                <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-gray-800">{d.user.name}</td>
                  <td className="px-4 py-3 text-gray-600 font-mono">{d.user.phone}</td>
                  <td className="px-4 py-3 text-gray-700">🚙 {d.vehicleName}</td>
                  <td className="px-4 py-3 text-gray-600 font-mono">{d.vehiclePlate}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 text-xs font-bold rounded-full ${STATUS_BADGE[d.status] ?? STATUS_BADGE.offline}`}>
                      {STATUS_LABEL[d.status] ?? d.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">⭐ {d.rating?.toFixed(1) ?? '0.0'}</td>
                  <td className="px-4 py-3 text-gray-700">{d.totalTrips ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Tambah Driver */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-black text-gray-800 mb-4">Tambah Driver Baru</h2>
            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg mb-4">{error}</p>}
            <form onSubmit={addDriver} className="space-y-3">
              {[
                { key: 'name', label: 'Nama Lengkap', placeholder: 'Nama driver', required: true },
                { key: 'phone', label: 'Nomor HP', placeholder: '08xxxxxxxxxx', required: true },
                { key: 'password', label: 'Password', placeholder: 'Password login', required: true },
                { key: 'vehicleName', label: 'Nama Kendaraan', placeholder: 'Jeep Rubicon', required: true },
                { key: 'vehiclePlate', label: 'Plat Nomor', placeholder: 'AD 1234 XX', required: true },
                { key: 'qrisImageUrl', label: 'URL Gambar QRIS (opsional)', placeholder: 'https://...', required: false },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">{f.label}</label>
                  <input
                    type={f.key === 'password' ? 'password' : 'text'}
                    value={(form as any)[f.key]}
                    onChange={(e) => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500"
                    required={f.required}
                  />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 text-sm font-bold text-white rounded-xl disabled:opacity-60"
                  style={{ backgroundColor: '#F59E0B' }}
                >
                  {loading ? 'Menyimpan...' : 'Tambah Driver'}
                </button>
                <button type="button" onClick={() => { setShowModal(false); setError('') }} className="flex-1 py-2.5 text-sm font-semibold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200">
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
