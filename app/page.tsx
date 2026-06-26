'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type CompanyWithPeriods = {
  id: string
  code: string
  name: string
  industry: string | null
  created_at: string
  financial_periods: { id: string; period: string; period_end_date: string | null }[]
}

export default function HomePage() {
  const [companies, setCompanies] = useState<CompanyWithPeriods[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)

  async function load() {
    const res = await fetch('/api/companies')
    const data = await res.json()
    setCompanies(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleDelete(id: string, name: string) {
    if (!confirm(`「${name}」を削除しますか？関連する決算データもすべて削除されます。`)) return
    setDeleting(id)
    await fetch(`/api/companies/${id}`, { method: 'DELETE' })
    await load()
    setDeleting(null)
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-slate-400">読み込み中...</div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-white">登録銘柄一覧</h1>
        <Link href="/input" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium">
          + 新規銘柄追加
        </Link>
      </div>

      {companies.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p className="text-5xl mb-4">📋</p>
          <p className="text-lg mb-2">銘柄がまだ登録されていません</p>
          <p className="text-sm mb-6">決算データを入力して分析を始めましょう</p>
          <Link href="/input" className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg transition-colors">
            決算データを入力する
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map(c => {
            const periods = c.financial_periods ?? []
            const latest = periods.sort((a, b) =>
              (b.period_end_date ?? b.period) > (a.period_end_date ?? a.period) ? 1 : -1
            )[0]
            return (
              <div key={c.id} className="bg-slate-800 border border-slate-700 rounded-xl p-5 hover:border-blue-500 transition-colors group">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className="text-xs font-mono bg-slate-700 text-slate-300 px-2 py-0.5 rounded mb-1 inline-block">{c.code}</span>
                    <h2 className="font-bold text-white text-lg leading-tight">{c.name}</h2>
                    {c.industry && <p className="text-xs text-slate-400 mt-0.5">{c.industry}</p>}
                  </div>
                  <button
                    onClick={() => handleDelete(c.id, c.name)}
                    disabled={deleting === c.id}
                    className="text-slate-500 hover:text-red-400 transition-colors text-sm opacity-0 group-hover:opacity-100"
                    title="削除"
                  >
                    🗑
                  </button>
                </div>
                <div className="text-sm text-slate-400 mb-4">
                  <span>{periods.length} 期分のデータ</span>
                  {latest && <span className="ml-2 text-slate-500">最新: {latest.period}</span>}
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/companies/${c.id}`}
                    className="flex-1 text-center bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg text-sm transition-colors"
                  >
                    詳細を見る
                  </Link>
                  <Link
                    href={`/input?company_id=${c.id}`}
                    className="flex-1 text-center bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 py-2 rounded-lg text-sm transition-colors"
                  >
                    + 期追加
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
