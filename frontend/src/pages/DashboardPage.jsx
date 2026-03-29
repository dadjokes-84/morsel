import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSettings } from '../context/SettingsContext'
import { getFoodEntries } from '../lib/api'
import { useAuth } from '../context/AuthContext'

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

export default function DashboardPage() {
  const { settings } = useSettings()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const data = await getFoodEntries(todayStr())
      setEntries(Array.isArray(data) ? data : [])
    } catch {
      setEntries([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const consumed = entries.reduce((sum, e) => sum + Number(e.calories || 0), 0)
  const goal = settings.calorieGoal || 2000
  const remaining = goal - consumed
  const pct = Math.min(100, Math.round((consumed / goal) * 100))

  const progressColor =
    pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-yellow-400' : 'bg-brand-500'

  return (
    <div className="px-4 pt-8 pb-4 max-w-lg mx-auto space-y-6">
      {/* Header */}
      <div>
        <p className="text-gray-500 text-sm">Good {getGreeting()},</p>
        <h1 className="text-2xl font-bold text-gray-900">
          {settings.displayName || user?.email?.split('@')[0] || 'there'} 👋
        </h1>
      </div>

      {/* Calories Remaining — hero card */}
      <div className="card text-center py-8">
        <p className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-2">
          Calories Remaining
        </p>
        <p
          className={`text-7xl font-extrabold tabular-nums leading-none ${
            remaining < 0 ? 'text-red-500' : 'text-brand-600'
          }`}
        >
          {remaining.toLocaleString()}
        </p>
        <p className="text-gray-400 text-sm mt-2">of {goal.toLocaleString()} goal</p>

        {/* Progress bar */}
        <div className="mt-4 bg-gray-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${progressColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">{consumed.toLocaleString()} consumed · {pct}%</p>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => navigate('/diary')}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <span>🍽</span> Add Food
        </button>
        <button
          onClick={() => navigate('/weight')}
          className="btn-secondary flex items-center justify-center gap-2"
        >
          <span>⚖️</span> Log Weight
        </button>
      </div>

      {/* Today's meals summary */}
      <div className="card">
        <h2 className="font-semibold text-gray-700 mb-3">Today's Log</h2>
        {loading ? (
          <p className="text-gray-400 text-sm">Loading…</p>
        ) : entries.length === 0 ? (
          <p className="text-gray-400 text-sm">Nothing logged yet. Add your first meal!</p>
        ) : (
          <ul className="space-y-2">
            {entries.slice(0, 5).map((e) => (
              <li key={e.id} className="flex justify-between text-sm">
                <span className="text-gray-700 truncate max-w-[60%]">{e.name}</span>
                <span className="font-medium text-gray-900">{Math.round(e.calories)} kcal</span>
              </li>
            ))}
            {entries.length > 5 && (
              <li
                className="text-brand-600 text-sm cursor-pointer"
                onClick={() => navigate('/diary')}
              >
                +{entries.length - 5} more — view all
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
