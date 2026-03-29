import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { createClient } from '@supabase/supabase-js'

const app = express()
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }))
app.use(express.json())

// Supabase admin client (service key — bypasses RLS)
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
)

// ---------------------------------------------------------------------------
// Helper: extract user from Supabase JWT
// The frontend sends `Authorization: Bearer <access_token>`
// ---------------------------------------------------------------------------
async function requireUser(req, res) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    res.status(401).json({ error: 'Missing auth token' })
    return null
  }
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token)
  if (error || !user) {
    res.status(401).json({ error: 'Invalid or expired token' })
    return null
  }
  return user
}

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => res.json({ ok: true }))

// ---------------------------------------------------------------------------
// Food entries
// ---------------------------------------------------------------------------

// GET /api/food-entries?date=YYYY-MM-DD
app.get('/api/food-entries', async (req, res) => {
  const user = await requireUser(req, res)
  if (!user) return

  const date = req.query.date || new Date().toISOString().split('T')[0]
  const startOfDay = `${date}T00:00:00.000Z`
  const endOfDay = `${date}T23:59:59.999Z`

  const { data, error } = await supabase
    .from('food_entries')
    .select('*')
    .eq('user_id', user.id)
    .gte('logged_at', startOfDay)
    .lte('logged_at', endOfDay)
    .order('logged_at', { ascending: false })

  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// POST /api/food-entries
app.post('/api/food-entries', async (req, res) => {
  const user = await requireUser(req, res)
  if (!user) return

  const { name, calories, serving_size, meal_tag } = req.body

  if (!name || calories === undefined) {
    return res.status(400).json({ error: 'name and calories are required' })
  }

  const { data, error } = await supabase
    .from('food_entries')
    .insert([{ user_id: user.id, name, calories, serving_size, meal_tag }])
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.status(201).json(data)
})

// DELETE /api/food-entries/:id
app.delete('/api/food-entries/:id', async (req, res) => {
  const user = await requireUser(req, res)
  if (!user) return

  const { error } = await supabase
    .from('food_entries')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', user.id)

  if (error) return res.status(500).json({ error: error.message })
  res.json({ ok: true })
})

// ---------------------------------------------------------------------------
// Weight entries
// ---------------------------------------------------------------------------

// GET /api/weight-entries  — last 30 days
app.get('/api/weight-entries', async (req, res) => {
  const user = await requireUser(req, res)
  if (!user) return

  const since = new Date()
  since.setDate(since.getDate() - 30)

  const { data, error } = await supabase
    .from('weight_entries')
    .select('*')
    .eq('user_id', user.id)
    .gte('logged_at', since.toISOString())
    .order('logged_at', { ascending: false })

  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// POST /api/weight-entries
app.post('/api/weight-entries', async (req, res) => {
  const user = await requireUser(req, res)
  if (!user) return

  const { weight_lbs } = req.body
  if (!weight_lbs || weight_lbs <= 0) {
    return res.status(400).json({ error: 'weight_lbs is required and must be positive' })
  }

  const { data, error } = await supabase
    .from('weight_entries')
    .insert([{ user_id: user.id, weight_lbs }])
    .select()
    .single()

  if (error) return res.status(500).json({ error: error.message })
  res.status(201).json(data)
})

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Morsel API running on http://localhost:${PORT}`)
})
