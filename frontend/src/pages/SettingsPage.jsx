import { useState } from 'react'
import { useSettings } from '../context/SettingsContext'
import { useAuth } from '../context/AuthContext'

export default function SettingsPage() {
  const { settings, updateSettings } = useSettings()
  const { user, signOut } = useAuth()

  const [goalInput, setGoalInput] = useState(String(settings.calorieGoal))
  const [nameInput, setNameInput] = useState(settings.displayName || '')
  const [saved, setSaved] = useState(false)

  function handleSave(e) {
    e.preventDefault()
    const goal = parseInt(goalInput, 10)
    if (!goal || goal < 100 || goal > 10000) return
    updateSettings({ calorieGoal: goal, displayName: nameInput.trim() })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="px-4 pt-8 pb-4 max-w-lg mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      {/* Profile */}
      <div className="card space-y-1">
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-3">Profile</p>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-lg">
            {(settings.displayName?.[0] || user?.email?.[0] || '?').toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-gray-900">
              {settings.displayName || user?.email?.split('@')[0] || 'User'}
            </p>
            <p className="text-sm text-gray-400">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Goals & preferences */}
      <div className="card">
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-4">Goals & Preferences</p>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              className="input"
              placeholder="Your name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Daily Calorie Goal
            </label>
            <input
              type="number"
              min="100"
              max="10000"
              step="50"
              className="input"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-1">Typical range: 1,200 – 3,500 kcal</p>
          </div>

          <button type="submit" className="btn-primary w-full">
            {saved ? '✓ Saved!' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* About */}
      <div className="card space-y-3">
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">About</p>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">App</span>
          <span className="text-gray-700 font-medium">Morsel</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Version</span>
          <span className="text-gray-700 font-medium">1.0.0</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Food Data</span>
          <span className="text-gray-700 font-medium">USDA FoodData Central + Open Food Facts</span>
        </div>
      </div>

      {/* Sign out */}
      <button
        onClick={signOut}
        className="w-full py-3 px-6 rounded-xl border border-red-200 text-red-500 font-medium text-sm hover:bg-red-50 transition-colors"
      >
        Sign Out
      </button>
    </div>
  )
}
