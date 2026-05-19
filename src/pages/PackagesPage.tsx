import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'

interface Package {
  id: string
  name: string
  description: string | null
  price: number
  durationHours: number
  destinations: string[]
  maxPax: number
  isActive: boolean
  centerLat: number | null
  centerLng: number | null
  radiusKm: number | null
}

interface FormState {
  name: string
  description: string
  price: string
  durationHours: string
  destinations: string
  maxPax: string
  radiusKm: string
}

const EMPTY_FORM: FormState = {
  name: '', description: '', price: '', durationHours: '2',
  destinations: '', maxPax: '4', radiusKm: '10',
}

export function PackagesPage() {
  const [packages, setPackages] = useState<Package[]>([])
  const [showModal, setShowModal] = useState(false)
  const [editPkg, setEditPkg] = useState<Package | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadPackages = useCallback(async () => {
    try {
      const res = await api.get<Package[]>('/packages/all')
      setPackages(Array.isArray(res) ? res : [])
    } catch { /* silently */ }
  }, [])

  useEffect(() => { loadPackages() }, [loadPackages])

  function openAdd() {
    setEditPkg(null)
    setForm(EMPTY_FORM)
    setError('')
    setShowModal(true)
  }

  function openEdit(pkg: Package) {
    setEditPkg(pkg)
    setForm({
      name: pkg.name,
      description: pkg.description ?? '',
      price: String(pkg.price),
      durationHours: String(pkg.durationHours ?? 2),
      destinations: (pkg.destinations ?? []).join('\n'),
      maxPax: String(pkg.maxPax ?? 4),
      radiusKm: String(pkg.radiusKm ?? 10),
    })
    setError('')
    setShowModal(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError('')
    try {
      const destinations = form.destinations
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean)
      if (destinations.length === 0) { setError('Destinasi wajib diisi minimal 1'); setLoading(false); return }

      const payload = {
        name: form.name,
        description: form.description || null,
        price: Number(form.price),
        durationHours: Number(form.durationHours),
        destinations,
        maxPax: Number(form.maxPax),
        radiusKm: form.radiusKm ? Number(form.radiusKm) : null,
      }

      if (editPkg) {
        await api.put(`/packages/${editPkg.id}`, payload)
      } else {
        await api.post('/packages', payload)
      }
      setShowModal(false)
      loadPackages()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal simpan paket')
    } finally {
      setLoading(false)
    }
  }

  async function toggleActive(pkg: Package) {
    try {
      await api.patch(`/packages/${pkg.id}/toggle`, {})
      loadPackages()
    } catch { /* silently */ }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{packages.length} paket terdaftar</p>
        <button
          onClick={openAdd}
          className="px-4 py-2 text-sm font-bold text-white rounded-xl shadow"
          style={{ backgroundColor: '#F59E0B' }}
        >
          + Tambah Paket
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Nama Paket', 'Harga', 'Durasi', 'Maks. Pax', 'Radius', 'Status', 'Aksi'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {packages.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Belum ada paket</td></tr>
              ) : packages.map(pkg => (
                <tr key={pkg.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-800">🚙 {pkg.name}</p>
                    {pkg.description && <p className="text-xs text-gray-500 mt-0.5 truncate max-w-xs">{pkg.description}</p>}
                    {pkg.destinations?.length > 0 && (
                      <p className="text-xs text-teal-600 mt-0.5 truncate max-w-xs">📍 {pkg.destinations.join(' → ')}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-bold text-teal-700">Rp {Number(pkg.price).toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3 text-gray-600">{pkg.durationHours ? `${pkg.durationHours} jam` : '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{pkg.maxPax ? `${pkg.maxPax} orang` : '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{pkg.radiusKm ? `${pkg.radiusKm} km` : '—'}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(pkg)}
                      className={`inline-flex px-3 py-1 text-xs font-bold rounded-full cursor-pointer transition-colors ${pkg.isActive ? 'bg-teal-100 text-teal-700 hover:bg-teal-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                    >
                      {pkg.isActive ? '● Aktif' : '● Nonaktif'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => openEdit(pkg)}
                      className="px-3 py-1.5 text-xs font-bold text-white rounded-lg"
                      style={{ backgroundColor: '#F59E0B' }}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-screen overflow-y-auto">
            <h2 className="text-lg font-black text-gray-800 mb-4">{editPkg ? 'Edit Paket' : 'Tambah Paket Baru'}</h2>
            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg mb-4">{error}</p>}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nama Paket</label>
                <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Paket Standar" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Deskripsi (opsional)</label>
                <input type="text" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Wisata keliling Solo..." className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Harga (Rp)</label>
                <input type="number" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} placeholder="250000" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Durasi (jam)</label>
                  <input type="number" value={form.durationHours} onChange={e => setForm(p => ({ ...p, durationHours: e.target.value }))} placeholder="2" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Maks. Penumpang</label>
                  <input type="number" value={form.maxPax} onChange={e => setForm(p => ({ ...p, maxPax: e.target.value }))} placeholder="4" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500" required />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Destinasi (satu per baris)</label>
                <textarea
                  value={form.destinations}
                  onChange={e => setForm(p => ({ ...p, destinations: e.target.value }))}
                  placeholder={"Pasar Gede\nPasar Klewer\nKraton Solo\nKampung Batik Laweyan"}
                  rows={4}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500 resize-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Radius Area (km, opsional)</label>
                <input type="number" value={form.radiusKm} onChange={e => setForm(p => ({ ...p, radiusKm: e.target.value }))} placeholder="10" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500" />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 text-sm font-bold text-white rounded-xl disabled:opacity-60"
                  style={{ backgroundColor: '#F59E0B' }}
                >
                  {loading ? 'Menyimpan...' : editPkg ? 'Simpan Perubahan' : 'Tambah Paket'}
                </button>
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 text-sm font-semibold text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200">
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
