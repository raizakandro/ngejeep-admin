import { useState, useEffect } from 'react'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { OrdersPage } from './pages/OrdersPage'
import { DriversPage } from './pages/DriversPage'
import { PackagesPage } from './pages/PackagesPage'
import './index.css'

type Page = 'dashboard' | 'orders' | 'drivers' | 'packages'

const NAV_ITEMS: { key: Page; label: string; icon: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: '\u{1F4CA}' },
  { key: 'orders', label: 'Pesanan', icon: '\u{1F4CB}' },
  { key: 'drivers', label: 'Driver', icon: '\u{1F699}' },
  { key: 'packages', label: 'Paket', icon: '\u{1F392}' },
]

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [page, setPage] = useState<Page>('dashboard')

  useEffect(() => {
    const handler = () => setToken(localStorage.getItem('token'))
    window.addEventListener('auth-changed', handler)
    return () => window.removeEventListener('auth-changed', handler)
  }, [])

  function handleLogout() {
    localStorage.removeItem('token')
    localStorage.removeItem('admin-user')
    setToken(null)
    window.dispatchEvent(new Event('auth-changed'))
  }

  if (!token) return <LoginPage onLogin={(t) => { localStorage.setItem('token', t); setToken(t); window.dispatchEvent(new Event('auth-changed')) }} />

  const adminUser = (() => { try { return JSON.parse(localStorage.getItem('admin-user') ?? '{}') } catch { return {} } })()

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 text-white flex flex-col shadow-xl" style={{ backgroundColor: '#0D9488' }}>
        <div className="p-6 border-b" style={{ borderColor: '#0F766E' }}>
          <div className="flex items-center gap-3">
            <img src="/jeep-logo.png" alt="Ngejeep" className="w-10 h-10 rounded-lg object-contain bg-white p-1" />
            <div>
              <p className="font-black text-lg leading-tight">Ngejeep</p>
              <p className="text-xs leading-tight" style={{ color: '#CCFBF1' }}>Admin Dashboard</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => setPage(item.key)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all"
              style={page === item.key
                ? { backgroundColor: '#fff', color: '#0D9488' }
                : { color: '#fff', backgroundColor: 'transparent' }
              }
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t" style={{ borderColor: '#0F766E' }}>
          <p className="text-xs mb-1" style={{ color: '#CCFBF1' }}>{adminUser.name ?? 'Admin'}</p>
          <button
            onClick={handleLogout}
            className="w-full text-sm text-white bg-red-500 hover:bg-red-600 rounded-lg px-4 py-2 font-semibold transition-colors"
          >
            Keluar
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between shadow-sm">
          <h1 className="text-xl font-black text-gray-800">
            {NAV_ITEMS.find(n => n.key === page)?.icon} {NAV_ITEMS.find(n => n.key === page)?.label}
          </h1>
          <p className="text-sm text-gray-500">
            Ngejeep Admin &middot; {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </header>

        <div className="p-8">
          {page === 'dashboard' && <DashboardPage />}
          {page === 'orders' && <OrdersPage />}
          {page === 'drivers' && <DriversPage />}
          {page === 'packages' && <PackagesPage />}
        </div>
      </main>
    </div>
  )
}

export default App
