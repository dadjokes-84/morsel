import { useState, useEffect, useCallback } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import { getWeightEntries, addWeightEntry } from '../lib/api'

function shortDate(ts) {
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

export default function WeightPage() {
  const [entries, setEntries] = useState([])
  const [weight, setWeight] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getWeightEntries()
      setEntries(Array.isArray(data) ? data : [])
    } catch {
      setEntries([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function handleLog(e) {
    e.preventDefault()
    const lbs = parseFloat(weight)
    if (!lbs || lbs <= 0) return setError('Enter a valid weight')
    setError(null)
    setSaving(true)
    try {
      await addWeightEntry({ weight_lbs: lbs })
      setWeight('')
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const chartData = [...entries]
    .sort((a, b) => new Date(a.logged_at) - new Date(b.logged_at))
    .map((e) => ({
      date: shortDate(e.logged_at),
      weight: Number(e.weight_lbs),
    }))

  const latest = entries[0]
  const oldest = chartData.length >= 2 ? chartData[0].weight : null
  const latestW = latest ? Number(latest.weight_lbs) : null
  const change = oldest && latestW ? (latestW - oldest).toFixed(1) : null

  return (
    <div className="px-4 pt-8 pb-4 max-w-lg mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Weight Tracker</h1>

      {/* Current + change */}
      {latestW && (
        <div className="card flex justify-around text-center">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Current</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{latestW}</p>
            <p className="text-sm text-gray-400">lbs</p>
          </div>
          {change !== null && (
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">30-day change</p>
              <p className={`text-3xl font-bold mt-1 ${
                parseFloat(change) < 0 ? 'text-brand-600' : parseFloat(change) > 0 ? 'text-red-500' : 'text-gray-700'
              }`}>
                {parseFloat(change) > 0 ? '+' : ''}{change}
              </p>
              <p className="text-sm text-gray-400">lbs</p>
            </div>
          )}
        </div>
      )}

      {/* Log weight form */}
      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-3">Log Today's Weight</h2>
        <form onSubmit={handleLog} className="flex gap-3 items-start">
          <div className="flex-1">
            <input
              type="number"
              step="0.1"
              min="50"
              max="999"
              className="input"
              placeholder="e.g. 175.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary py-3 px-5"
          >
            {saving ? '…' : 'Log'}
          </button>
        </form>
      </div>

      {/* Chart */}
      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-4">Last 30 Days</h2>
        {loading ? (
          <p className="text-gray-400 text-sm">Loading…</p>
        ) : chartData.length < 2 ? (
          <p className="text-gray-400 text-sm">Log at least 2 entries to see your trend.</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: 12,
                  fontSize: 13,
                }}
                formatter={(v) => [`${v} lbs`, 'Weight']}
              />
              <Line
                type="monotone"
                dataKey="weight"
                stroke="#16a34a"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#16a34a', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* History list */}
      {entries.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-3">History</h2>
          <ul className="space-y-2">
            {entries.slice(0, 10).map((e) => (
              <li key={e.id} className="flex justify-between text-sm">
                <span className="text-gray-500">
                  {new Date(e.logged_at).toLocaleDateString(undefined, {
                    weekday: 'short', month: 'short', day: 'numeric'
                  })}
                </span>
                <span className="font-semibold text-gray-800">{Number(e.weight_lbs).toFixed(1)} lbs</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
