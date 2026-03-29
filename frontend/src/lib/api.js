/**
 * API client — talks to the Express backend.
 * Falls back to direct Supabase calls if VITE_API_URL is not set.
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || 'API error')
  }
  return res.json()
}

// Food entries
export const getFoodEntries = (date) =>
  apiFetch(`/food-entries?date=${date}`)

export const addFoodEntry = (entry) =>
  apiFetch('/food-entries', {
    method: 'POST',
    body: JSON.stringify(entry),
  })

export const deleteFoodEntry = (id) =>
  apiFetch(`/food-entries/${id}`, { method: 'DELETE' })

// Weight entries
export const getWeightEntries = () =>
  apiFetch('/weight-entries')

export const addWeightEntry = (entry) =>
  apiFetch('/weight-entries', {
    method: 'POST',
    body: JSON.stringify(entry),
  })

// External food APIs (called directly from browser — no sensitive keys needed)
export async function searchOpenFoodFacts(barcode) {
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
  )
  const data = await res.json()
  if (data.status !== 1 || !data.product) return null
  const p = data.product
  const kcal =
    p.nutriments?.['energy-kcal_serving'] ||
    p.nutriments?.['energy-kcal_100g'] ||
    p.nutriments?.energy_serving ||
    0
  return {
    name: p.product_name || p.brands || 'Unknown product',
    calories: Math.round(kcal),
    serving_size: p.serving_size || '1 serving',
    source: 'openfoodfacts',
  }
}

export async function searchUSDA(query) {
  const apiKey = import.meta.env.VITE_USDA_API_KEY || 'DEMO_KEY'
  const res = await fetch(
    `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&api_key=${apiKey}&pageSize=20`
  )
  const data = await res.json()
  if (!data.foods) return []
  return data.foods.map((f) => {
    const kcalNutrient = f.foodNutrients?.find(
      (n) => n.nutrientName === 'Energy' && n.unitName === 'KCAL'
    )
    return {
      name: f.description,
      calories: Math.round(kcalNutrient?.value || 0),
      serving_size: f.servingSize
        ? `${f.servingSize}${f.servingSizeUnit || 'g'}`
        : '100g',
      source: 'usda',
      fdcId: f.fdcId,
    }
  })
}
