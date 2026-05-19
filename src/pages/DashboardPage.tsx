import { useState, useEffect } from 'react'
import { api } from '../services/api'
import { connectAdminSocket, disconnectAdminSocket } from '../services/socket'

interface Stats {
  totalOrders: number
  completedOrders: number
  onlineDrivers: number
  revenue: number
}

interface Order {
  id: string
  orderCode: string
  customer: { name: string; phone: string }
  driver?: { user: { name: string } }
  package: { name: string }
  status: string
  totalPrice: number
  createdAt: string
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

export function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [orders, setOrders] = useState<Order[]>([])

  async function loadData() {
    try {
      const [statsRes, ordersRes] = await Promise.all([
        api.get<Stats>('/orders/stats/today'),
        api.get<Order[]>('/orders'),
      ])
      setStats(statsRes)
      setOrders(Array.isArray(ordersRes) ? ordersRes.slice(0, 5) : [])
    } catch { /* silently fail */ }
  }

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 30000)

    const socket = connectAdminSocket()
    socket.on('driver:status-changed', () => loadData())

    return () => {
      clearInterval(interval)
      socket.off('driver:status-changed')
      disconnectAdminSocket()
    }
  }, [])

  const statCards = [
    { label: 'Order Hari Ini', value: stats?.totalOrders ?? '—', icon: '📋', color: 'bg-blue-50 text-blue-600' },
    { label: 'Selesai', value: stats?.completedOrders ?? '—', icon: '✅', color: 'bg-green-50 text-green-600' },
    { label: 'Driver Online', value: stats?.onlineDrivers ?? '—', icon: '🚙', color: 'bg-teal-50 text-teal-600' },
    { label: 'Revenue Hari Ini', value: stats?.revenue != null ? `Rp ${Number(stats.revenue).toLocaleString('id-ID')}` : '—', icon: '💰', color: 'bg-amber-50 text-amber-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl text-xl mb-4 ${card.color}`}>
              {card.icon}
            </div>
            <p className="text-2xl font-black text-gray-800">{card.value}</p>
            <p className="text-sm text-gray-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Recent orders */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-black text-gray-800">Order Terbaru</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Kode Order', 'Customer', 'Paket', 'Status', 'Total'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Belum ada order</td></tr>
              ) : orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-semibold text-teal-700">{o.orderCode}</td>
                  <td className="px-4 py-3 text-gray-700">{o.customer?.name}</td>
                  <td className="px-4 py-3 text-gray-600">{o.package?.name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[o.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {STATUS_LABELS[o.status] ?? o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-800">Rp {Number(o.totalPrice).toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
