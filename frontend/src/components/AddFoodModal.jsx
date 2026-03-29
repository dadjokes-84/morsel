import { useState, useRef, useEffect, useCallback } from 'react'
import { searchOpenFoodFacts, searchUSDA, addFoodEntry } from '../lib/api'

const MEAL_TAGS = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

export default function AddFoodModal({ onClose, onAdded }) {
  const [tab, setTab] = useState('search') // 'scan' | 'search'
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [selected, setSelected] = useState(null)
  const [servings, setServings] = useState('1')
  const [mealTag, setMealTag] = useState('Breakfast')
  const [saving, setSaving] = useState(false)
  const [scanError, setScanError] = useState(null)
  const [searchError, setSearchError] = useState(null)

  // Barcode scanner refs
  const videoRef = useRef(null)
  const codeReaderRef = useRef(null)
  const streamRef = useRef(null)

  // Stop camera when closing or switching tabs
  const stopCamera = useCallback(() => {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset?.()
      codeReaderRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => stopCamera()
  }, [stopCamera])

  useEffect(() => {
    if (tab !== 'scan') stopCamera()
  }, [tab, stopCamera])

  // Start barcode scanner
  async function startScanner() {
    setScanError(null)
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library')
      const codeReader = new BrowserMultiFormatReader()
      codeReaderRef.current = codeReader

      const devices = await BrowserMultiFormatReader.listVideoInputDevices()
      if (!devices?.length) throw new Error('No camera found')

      // Prefer rear camera
      const device =
        devices.find((d) => /back|rear|environment/i.test(d.label)) ||
        devices[devices.length - 1]

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: device.deviceId, facingMode: 'environment' },
      })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream

      codeReader.decodeFromStream(stream, videoRef.current, async (result, err) => {
        if (result) {
          stopCamera()
          const text = result.getText()
          setScanError('Looking up barcode…')
          try {
            const food = await searchOpenFoodFacts(text)
            if (food) {
              setSelected(food)
              setScanError(null)
            } else {
              setScanError(`No product found for barcode ${text}`)
            }
          } catch {
            setScanError('Failed to look up barcode')
          }
        }
      })
    } catch (err) {
      setScanError(err.message || 'Camera error')
    }
  }

  async function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    setSearchError(null)
    setSearching(true)
    setResults([])
    try {
      const data = await searchUSDA(query.trim())
      setResults(data)
      if (!data.length) setSearchError('No results found. Try a different term.')
    } catch {
      setSearchError('Search failed. Check your connection.')
    } finally {
      setSearching(false)
    }
  }

  async function handleConfirm() {
    if (!selected) return
    setSaving(true)
    try {
      const entry = {
        name: selected.name,
        calories: Math.round(selected.calories * parseFloat(servings || '1')),
        serving_size: selected.serving_size,
        meal_tag: mealTag,
      }
      await addFoodEntry(entry)
      onAdded?.()
      onClose()
    } catch (err) {
      alert('Failed to save entry: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold">Add Food</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        {/* If a food is selected, show confirm screen */}
        {selected ? (
          <div className="px-6 py-5 space-y-5">
            <div className="card bg-brand-50 border-brand-100">
              <p className="font-semibold text-gray-900 text-base">{selected.name}</p>
              <p className="text-gray-500 text-sm mt-0.5">
                {Math.round(selected.calories * parseFloat(servings || '1'))} kcal
                {selected.serving_size ? ` · ${selected.serving_size}` : ''}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Servings</label>
              <input
                type="number"
                min="0.25"
                step="0.25"
                className="input"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Meal</label>
              <div className="flex gap-2 flex-wrap">
                {MEAL_TAGS.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setMealTag(tag)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                      mealTag === tag
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-gray-600 border-gray-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setSelected(null)}>
                Back
              </button>
              <button
                className="btn-primary flex-1"
                onClick={handleConfirm}
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Add to Diary'}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div className="flex border-b border-gray-100">
              {['search', 'scan'].map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 py-3 text-sm font-medium transition-colors ${
                    tab === t
                      ? 'text-brand-600 border-b-2 border-brand-600'
                      : 'text-gray-400'
                  }`}
                >
                  {t === 'search' ? '🔍 Search' : '📷 Scan Barcode'}
                </button>
              ))}
            </div>

            {/* Search tab */}
            {tab === 'search' && (
              <div className="px-6 py-5 space-y-4">
                <form onSubmit={handleSearch} className="flex gap-2">
                  <input
                    type="search"
                    className="input flex-1"
                    placeholder="e.g. Greek yogurt, banana…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={searching}
                    className="btn-primary px-4 py-3"
                  >
                    {searching ? '…' : 'Go'}
                  </button>
                </form>

                {searchError && (
                  <p className="text-sm text-gray-500">{searchError}</p>
                )}

                <ul className="space-y-2 max-h-72 overflow-y-auto">
                  {results.map((item, i) => (
                    <li key={item.fdcId || i}>
                      <button
                        onClick={() => setSelected(item)}
                        className="w-full text-left px-4 py-3 rounded-xl border border-gray-100 hover:border-brand-200 hover:bg-brand-50 transition-colors"
                      >
                        <p className="text-sm font-medium text-gray-800 leading-tight">{item.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {item.calories} kcal · {item.serving_size}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Scan tab */}
            {tab === 'scan' && (
              <div className="px-6 py-5 space-y-4">
                <div className="bg-gray-900 rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative">
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                    playsInline
                    muted
                    autoPlay
                  />
                  {!streamRef.current && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                      <p className="text-white text-sm">Camera not active</p>
                      <button className="btn-primary" onClick={startScanner}>
                        Start Camera
                      </button>
                    </div>
                  )}
                  {/* Scan guide overlay */}
                  {streamRef.current && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-48 h-28 border-2 border-brand-400 rounded-lg opacity-70" />
                    </div>
                  )}
                </div>

                {scanError && (
                  <p className={`text-sm text-center ${scanError.startsWith('Looking') ? 'text-brand-600' : 'text-red-500'}`}>
                    {scanError}
                  </p>
                )}

                <p className="text-xs text-gray-400 text-center">
                  Point camera at a barcode. Powered by Open Food Facts.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
