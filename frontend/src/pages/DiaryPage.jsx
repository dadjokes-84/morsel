import { useState, useEffect, useCallback } from 'react'
import { getFoodEntries, deleteFoodEntry } from '../lib/api'
import AddFoodModal from '../components/AddFoodModal'

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const MEAL_ORDER = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

export default function DiaryPage() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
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

  async function handleDelete(id) {
    setDeleting(id)
    try {
      await deleteFoodEntry(id)
      setEntries((prev) => prev.filter((e) => e.id !== id))
    } catch {
      alert('Failed to delete entry')
    } finally {
      setDeleting(null)
    }
  }

  // Group entries by meal_tag
  const grouped = MEAL_ORDER.reduce((acc, tag) => {
    const items = entries.filter((e) => e.meal_tag === tag)
    if (items.length) acc[tag] = items
    return acc
  }, {})
  const untagged = entries.filter((e) => !e.meal_tag || !MEAL_ORDER.includes(e.meal_tag))
  if (untagged.length) grouped['Other'] = untagged

  const totalCalories = entries.reduce((s, e) => s + Number(e.calories || 0), 0)

  return (
    <div className="px-4 pt-8 pb-4 max-w-lg mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Food Diary</h1>
          <p className="text-gray-400 text-sm">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="btn-primary py-2 px-4 text-sm"
        >
          + Add
        </button>
      </div>

      {/* Total */}
      <div className="card flex justify-between items-center">
        <span className="text-gray-500 text-sm">Total Today</span>
        <span className="text-2xl font-bold text-brand-600">{totalCalories.toLocaleString()} kcal</span>
      </div>

      {/* Entries grouped by meal */}
      {loading ? (
        <p className="text-gray-400 text-sm text-center py-12">Loading…</p>
      ) : entries.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-3">🍽</div>
          <p className="text-gray-500">Nothing logged yet today.</p>
          <button
            onClick={() => setShowAdd(true)}
            className="btn-primary mt-4 text-sm"
          >
            Add your first meal
          </button>
        </div>
      ) : (
        Object.entries(grouped).map(([mealTag, items]) => (
          <div key={mealTag} className="card space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-gray-700">{mealTag}</h3>
              <span className="text-xs text-gray-400">
                {Math.round(items.reduce((s, e) => s + Number(e.calories || 0), 0))} kcal
              </span>
            </div>
            {items.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{entry.name}</p>
                  <p className="text-xs text-gray-400">
                    {formatTime(entry.logged_at)}
                    {entry.serving_size ? ` · ${entry.serving_size}` : ''}
                  </p>
                </div>
                <span className="text-sm font-semibold text-gray-700 tabular-nums">
                  {Math.round(entry.calories)} kcal
                </span>
                <button
                  onClick={() => handleDelete(entry.id)}
                  disabled={deleting === entry.id}
                  className="text-gray-300 hover:text-red-400 transition-colors text-lg leading-none ml-1"
                  aria-label="Delete"
                >
                  {deleting === entry.id ? '…' : '×'}
                </button>
              </div>
            ))}
          </div>
        ))
      )}

      {showAdd && (
        <AddFoodModal
          onClose={() => setShowAdd(false)}
          onAdded={load}
        />
      )}
    </div>
  )
}
