'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts'
import { FinancialPeriod } from '@/lib/supabase'
import { calcMetrics } from '@/lib/calculations'

type Company = {
  id: string; code: string; name: string; industry: string | null
  financial_periods: FinancialPeriod[]
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

function fmt(n: number | null | undefined, digits = 0): string {
  if (n == null) return '—'
  return n.toLocaleString('ja-JP', { maximumFractionDigits: digits })
}

function fmtPct(n: number | null | undefined): string {
  if (n == null) return '—'
  return `${n.toFixed(1)}%`
}

function SummaryCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className="text-xl font-bold text-white">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  )
}

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [company, setCompany] = useState<Company | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'costs' | 'table'>('overview')
  const [deletingPeriod, setDeletingPeriod] = useState<string | null>(null)

  async function load() {
    const res = await fetch(`/api/companies/${id}`)
    const data = await res.json()
    setCompany(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">読み込み中...</div>
  if (!company) return <div className="text-center py-20 text-slate-400">銘柄が見つかりません</div>

  const periods = [...(company.financial_periods ?? [])].sort((a, b) =>
    (a.period_end_date ?? a.period) > (b.period_end_date ?? b.period) ? 1 : -1
  )

  const metricsArr = periods.map((p, i) => ({
    period: p,
    metrics: calcMetrics(p, i > 0 ? periods[i - 1] : undefined),
  }))

  const latest = metricsArr[metricsArr.length - 1]

  const chartData = metricsArr.map(({ period: p, metrics: m }) => ({
    name: p.period,
    '売上高': p.revenue,
    '営業利益': p.operating_income,
    '純利益': p.net_income,
    '営業利益率': m.operatingMargin,
    'ROE': m.roe,
    '自己資本比率': m.equityRatio,
    '売上成長率': m.revenueGrowth,
    'EPS成長率': m.epsGrowth,
    '営業CF': p.operating_cf,
    '損益分岐点': m.breakeven,
    '安全余裕率': m.safetyMargin,
    '売上原価率': m.costRate,
    '販管費率': m.sgaRate,
    '人件費': p.personnel_expenses,
    '広告費': p.advertising_expenses,
    '賃借料': p.rent_expenses,
    '減価償却費': p.depreciation,
    'その他販管費': p.other_sga,
  }))

  async function deletePeriod(pid: string) {
    if (!confirm('この期のデータを削除しますか？')) return
    setDeletingPeriod(pid)
    await fetch(`/api/periods/${pid}`, { method: 'DELETE' })
    await load()
    setDeletingPeriod(null)
  }

  const costPieData = latest ? [
    { name: '変動費（売上原価）', value: latest.metrics.variableCost },
    { name: '固定費', value: latest.metrics.fixedCost },
    { name: '準固定費（広告）', value: latest.metrics.semiFix },
  ].filter(d => d.value > 0) : []

  const tabs = [
    { id: 'overview', label: '時系列グラフ' },
    { id: 'costs', label: '経費分析' },
    { id: 'table', label: 'データテーブル' },
  ] as const

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <button onClick={() => router.push('/')} className="text-slate-400 hover:text-white text-sm">← 一覧</button>
            <span className="font-mono text-sm bg-slate-700 text-slate-300 px-2 py-0.5 rounded">{company.code}</span>
          </div>
          <h1 className="text-2xl font-bold text-white">{company.name}</h1>
          {company.industry && <p className="text-sm text-slate-400 mt-0.5">{company.industry}</p>}
          <p className="text-xs text-slate-500 mt-1">{periods.length} 期分のデータ登録済み</p>
        </div>
        <Link href={`/input?company_id=${id}`} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm transition-colors">
          + 期追加
        </Link>
      </div>

      {/* Summary cards */}
      {latest && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <SummaryCard label="売上高（百万円）" value={fmt(latest.period.revenue)} sub={latest.period.period} />
          <SummaryCard label="営業利益率" value={fmtPct(latest.metrics.operatingMargin)} />
          <SummaryCard label="ROE" value={fmtPct(latest.metrics.roe)} />
          <SummaryCard label="自己資本比率" value={fmtPct(latest.metrics.equityRatio)} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-slate-800/50 p-1 rounded-lg w-fit">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <ChartCard title="売上高・営業利益・純利益 推移（百万円）">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Legend />
                <Line type="monotone" dataKey="売上高" stroke={COLORS[0]} strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="営業利益" stroke={COLORS[1]} strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="純利益" stroke={COLORS[2]} strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="売上成長率・EPS成長率 推移（%）">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} formatter={(v) => typeof v === 'number' ? `${v.toFixed(1)}%` : ''} />
                <Legend />
                <Line type="monotone" dataKey="売上成長率" stroke={COLORS[0]} strokeWidth={2} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="EPS成長率" stroke={COLORS[2]} strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ChartCard title="営業利益率・ROE 推移（%）">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} formatter={(v) => typeof v === 'number' ? `${v.toFixed(1)}%` : ''} />
                  <Legend />
                  <Line type="monotone" dataKey="営業利益率" stroke={COLORS[1]} strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="ROE" stroke={COLORS[3]} strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="自己資本比率 推移（%）">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} formatter={(v) => typeof v === 'number' ? `${v.toFixed(1)}%` : ''} />
                  <Area type="monotone" dataKey="自己資本比率" stroke={COLORS[4]} fill={`${COLORS[4]}33`} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard title="営業CF 推移（百万円）">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Bar dataKey="営業CF" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}

      {/* Cost analysis tab */}
      {activeTab === 'costs' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ChartCard title="売上原価率・販管費率 推移（%）">
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} formatter={(v) => typeof v === 'number' ? `${v.toFixed(1)}%` : ''} />
                  <Legend />
                  <Line type="monotone" dataKey="売上原価率" stroke={COLORS[3]} strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="販管費率" stroke={COLORS[2]} strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            {costPieData.length > 0 && (
              <ChartCard title={`費用構造（最新期: ${latest?.period.period}）`}>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={costPieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                      {costPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>
            )}
          </div>

          <ChartCard title="販管費内訳 推移（百万円）">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="人件費" stackId="a" fill={COLORS[0]} />
                <Bar dataKey="広告費" stackId="a" fill={COLORS[1]} />
                <Bar dataKey="賃借料" stackId="a" fill={COLORS[2]} />
                <Bar dataKey="減価償却費" stackId="a" fill={COLORS[3]} />
                <Bar dataKey="その他販管費" stackId="a" fill={COLORS[4]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ChartCard title="損益分岐点分析（百万円）">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                  <Legend />
                  <Bar dataKey="売上高" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="損益分岐点" fill={COLORS[3]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="安全余裕率 推移（%）">
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} formatter={(v) => typeof v === 'number' ? `${v.toFixed(1)}%` : ''} />
                  <Area type="monotone" dataKey="安全余裕率" stroke={COLORS[1]} fill={`${COLORS[1]}33`} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </div>
      )}

      {/* Data table tab */}
      {activeTab === 'table' && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700 bg-slate-900/50">
                  <th className="text-left px-4 py-3 text-slate-400 font-medium sticky left-0 bg-slate-900/90">決算期</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">売上高</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">営業利益</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">純利益</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">営業利益率</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">ROE</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">自己資本比率</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">EPS</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">総資産</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">自己資本</th>
                  <th className="text-right px-4 py-3 text-slate-400 font-medium whitespace-nowrap">営業CF</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {metricsArr.map(({ period: p, metrics: m }) => (
                  <tr key={p.id} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-white sticky left-0 bg-slate-800 whitespace-nowrap">{p.period}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmt(p.revenue)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmt(p.operating_income)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmt(p.net_income)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmtPct(m.operatingMargin)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmtPct(m.roe)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmtPct(m.equityRatio)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmt(p.eps, 2)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmt(p.total_assets)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmt(p.equity)}</td>
                    <td className="px-4 py-3 text-right text-slate-300 whitespace-nowrap">{fmt(p.operating_cf)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link href={`/input?company_id=${id}&period_id=${p.id}`} className="text-xs text-blue-400 hover:text-blue-300">編集</Link>
                        <button
                          onClick={() => deletePeriod(p.id)}
                          disabled={deletingPeriod === p.id}
                          className="text-xs text-red-400 hover:text-red-300 disabled:opacity-50"
                        >削除</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
      <h3 className="text-sm font-medium text-slate-300 mb-4">{title}</h3>
      {children}
    </div>
  )
}
