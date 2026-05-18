import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'

interface Order {
  id: string
  orderCode: string
  customer: { name: string; phone: string }
  driver?: { user: { name: string } }
  package: { name: string }
  status: string
  totalPrice: number
  pax: number
  createdAt: string
}

interface Driver {
  id: string
  user: { name: string }
  vehicleName: string
  status: string
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Menunggu', CONFIRMED: 'Dikonfirmasi', DRIVER_OTW: 'Driver OTW',
  DRIVER_ARRIVED: 'Driver Tiba', IN_PROGRESS: 'Berjalan', COMPLETED: 'Selesai', CANCELLED: 'Dibatalkan',
}
const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700', CONFIRMED: 'bg-blue-100 text-blue-700',
  DRIVER_OTW: 'bg-indigo-100 text-indigo-700', DRIVER_ARRIVED: 'bg-purple-100 text-purple-700',
  IN_PROGRESS: 'bg-teal-100 text-teal-700', COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
}

type FilterStatus = 'ALL' | 'PENDING' | 'ACTIVE' | 'COMPLETED'

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [filter, setFilter] = useState<FilterStatus>('ALL')
  const [assigning, setAssigning] = useState<string | null>(null)
  const [selectedDriver, setSelectedDriver] = useState('')
  const [loading, setLoading] = useState(false)

  const loadOrders = useCallback(async () => {
    try {
      const [ordersRes, driversRes] = await Promise.all([
        api.get<Order[]>('/orders'),
        api.get<Driver[]>('/drivers'),
      ])
      setOrders(Array.isArray(ordersRes) ? ordersRes : [])
      setDrivers(Array.isArray(driversRes) ? driversRes : [])
    } catch { /* silently */ }
  }, [])

  useEffect(() => { loadOrders() }, [loadOrders])

  const filtered = orders.filter(o => {
    if (filter === 'ALL') return true
    if (filter === 'PENDING') return o.status === 'PENDING'
    if (filter === 'ACTIVE') return ['CONFIRMED', 'DRIVER_OTW', 'DRIVER_ARRIVED', 'IN_PROGRESS'].includes(o.status)
    if (filter === 'COMPLETED') return ['COMPLETED', 'CANCELLED'].includes(o.status)
    return true
  })

  async function assignDriver(orderId: string) {
    if (!selectedDriver) return
    setLoading(true)
    try {
      await api.patch(`/orders/${orderId}/assign`, { driverId: selectedDriver })
      setAssigning(null)
      setSelectedDriver('')
      loadOrders()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Gagal assign driver')
    } finally {
      setLoading(false)
    }
  }

  const FILTER_TABS: { key: FilterStatus; label: string }[] = [
    { key: 'ALL', label: 'Semua' },
    { key: 'PENDING', label: 'Pending' },
    { key: 'ACTIVE', label: 'Aktif' },
    { key: 'COMPLETED', label: 'Selesai' },
  ]

  return (
    <div className="space-y-4">
      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {FILTER_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              filter === tab.key ? 'text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
            style={filter === tab.key ? { backgroundColor: '#0D9488' } : {}}
          >
            {tab.label}
          </button>
        ))}
        <button onClick={loadOrders} className="ml-auto px-4 py-2 rounded-xl text-sm font-semibold bg-white border border-gray-200 hover:bg-gray-100 transition-all">
          🔄 Refresh
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Kode', 'Customer', 'Paket', 'Status', 'Driver', 'Total', 'Aksi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Tidak ada order</td></tr>
              ) : filtered.map(o => (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-teal-700 whitespace-nowrap">{o.orderCode}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{o.customer?.name}</td>
                  <td className="px-4 py-3 text-gray-600">{o.package?.name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[o.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {STATUS_LABELS[o.status] ?? o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{o.driver?.user?.name ?? '—'}</td>
                  <td className="px-4 py-3 font-semibold text-gray-800 whitespace-nowrap">
                    Rp {Number(o.totalPrice).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3">
                    {o.status === 'PENDING' && (
                      assigning === o.id ? (
                        <div className="flex gap-2 items-center">
                          <select
                            value={selectedDriver}
                            onChange={(e) => setSelectedDriver(e.target.value)}
                            className="border border-gray-300 rounded-lg px-2 py-1 text-xs"
                          >
                            <option value="">Pilih driver</option>
                            {drivers.filter(d => d.status === 'online').map(d => (
                              <option key={d.id} value={d.id}>{d.user.name} - {d.vehicleName}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => assignDriver(o.id)}
                            disabled={loading || !selectedDriver}
                            className="px-3 py-1 text-xs font-bold text-white rounded-lg disabled:opacity-50"
                            style={{ backgroundColor: '#0D9488' }}
                          >
                            OK
                          </button>
                          <button onClick={() => setAssigning(null)} className="px-3 py-1 text-xs font-bold text-gray-500 bg-gray-100 rounded-lg">
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setAssigning(o.id)}
                          className="px-3 py-1.5 text-xs font-bold text-white rounded-lg"
                          style={{ backgroundColor: '#F59E0B' }}
                        >
                          Assign Driver
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
