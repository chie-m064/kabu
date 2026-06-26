import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'placeholder'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Company = {
  id: string
  code: string
  name: string
  industry: string | null
  created_at: string
}

export type FinancialPeriod = {
  id: string
  company_id: string
  period: string
  period_end_date: string | null
  // P/L
  revenue: number | null
  cost_of_sales: number | null
  gross_profit: number | null
  sga_expenses: number | null
  operating_income: number | null
  ordinary_income: number | null
  net_income: number | null
  // SGA breakdown
  personnel_expenses: number | null
  advertising_expenses: number | null
  rent_expenses: number | null
  depreciation: number | null
  other_sga: number | null
  // B/S
  total_assets: number | null
  equity: number | null
  interest_bearing_debt: number | null
  inventory: number | null
  // C/F
  operating_cf: number | null
  investing_cf: number | null
  financing_cf: number | null
  // Per-share
  eps: number | null
  shares_outstanding: number | null
  // Raw
  raw_text: string | null
  created_at: string
}
