'use client'

import { useEffect, useState, Suspense, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { extractFinancialData, ExtractedData } from '@/lib/parser'

async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  let text = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    text += content.items.map((item) => ('str' in item ? item.str : '')).join(' ') + '\n'
  }
  return text
}

type NumericFields = {
  revenue: string; cost_of_sales: string; gross_profit: string; sga_expenses: string
  operating_income: string; ordinary_income: string; net_income: string
  personnel_expenses: string; advertising_expenses: string; rent_expenses: string
  depreciation: string; other_sga: string
  total_assets: string; equity: string; interest_bearing_debt: string; inventory: string
  operating_cf: string; investing_cf: string; financing_cf: string
  eps: string; shares_outstanding: string
}

const FIELD_LABELS: Record<keyof NumericFields, string> = {
  revenue: '売上高',
  cost_of_sales: '売上原価',
  gross_profit: '売上総利益',
  sga_expenses: '販売費及び一般管理費',
  operating_income: '営業利益',
  ordinary_income: '経常利益',
  net_income: '当期純利益',
  personnel_expenses: '人件費',
  advertising_expenses: '広告宣伝費',
  rent_expenses: '賃借料',
  depreciation: '減価償却費',
  other_sga: 'その他販管費',
  total_assets: '総資産',
  equity: '自己資本',
  interest_bearing_debt: '有利子負債',
  inventory: '棚卸資産',
  operating_cf: '営業CF',
  investing_cf: '投資CF',
  financing_cf: '財務CF',
  eps: 'EPS（円）',
  shares_outstanding: '発行済株式数（千株）',
}

const FIELD_GROUPS = [
  { label: '損益計算書（P/L）', fields: ['revenue','cost_of_sales','gross_profit','sga_expenses','operating_income','ordinary_income','net_income'] as (keyof NumericFields)[] },
  { label: '販管費の内訳', fields: ['personnel_expenses','advertising_expenses','rent_expenses','depreciation','other_sga'] as (keyof NumericFields)[] },
  { label: '貸借対照表（B/S）', fields: ['total_assets','equity','interest_bearing_debt','inventory'] as (keyof NumericFields)[] },
  { label: 'キャッシュフロー（C/F）', fields: ['operating_cf','investing_cf','financing_cf'] as (keyof NumericFields)[] },
  { label: '1株あたり指標', fields: ['eps','shares_outstanding'] as (keyof NumericFields)[] },
]

function emptyFields(): NumericFields {
  return Object.fromEntries(Object.keys(FIELD_LABELS).map(k => [k, ''])) as NumericFields
}

function InputPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const prefillCompanyId = searchParams.get('company_id')

  const [companyCode, setCompanyCode] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [industry, setIndustry] = useState('')
  const [period, setPeriod] = useState('')
  const [periodEndDate, setPeriodEndDate] = useState('')
  const [rawText, setRawText] = useState('')
  const [pdfLoading, setPdfLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fields, setFields] = useState<NumericFields>(emptyFields())
  const [extracted, setExtracted] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [existingCompany, setExistingCompany] = useState<{ id: string; name: string; code: string } | null>(null)

  useEffect(() => {
    if (prefillCompanyId) {
      fetch(`/api/companies/${prefillCompanyId}`).then(r => r.json()).then(d => {
        if (d.id) {
          setExistingCompany(d)
          setCompanyCode(d.code)
          setCompanyName(d.name)
          setIndustry(d.industry ?? '')
        }
      })
    }
  }, [prefillCompanyId])

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPdfLoading(true)
    try {
      const text = await extractTextFromPdf(file)
      setRawText(text)
    } catch {
      alert('PDFの読み込みに失敗しました')
    } finally {
      setPdfLoading(false)
    }
  }

  function handleExtract() {
    if (!rawText.trim()) return
    const result: ExtractedData = extractFinancialData(rawText)
    const newFields = { ...fields }
    const newExtracted = new Set<string>()
    for (const [k, v] of Object.entries(result)) {
      if (v !== undefined) {
        newFields[k as keyof NumericFields] = String(v)
        newExtracted.add(k)
      }
    }
    setFields(newFields)
    setExtracted(newExtracted)
  }

  async function handleSave() {
    if (!companyCode || !companyName || !period) {
      setError('証券コード・銘柄名・決算期は必須です')
      return
    }
    setSaving(true)
    setError('')
    try {
      let companyId = prefillCompanyId ?? existingCompany?.id

      if (!companyId) {
        const res = await fetch('/api/companies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: companyCode, name: companyName, industry }),
        })
        const data = await res.json()
        if (!res.ok) { setError(data.error); setSaving(false); return }
        companyId = data.id
      }

      const numericData: Record<string, number | null> = {}
      for (const [k, v] of Object.entries(fields)) {
        numericData[k] = v !== '' ? parseFloat(v) : null
      }

      const res = await fetch('/api/periods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: companyId,
          period,
          period_end_date: periodEndDate || null,
          raw_text: rawText || null,
          ...numericData,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error); setSaving(false); return }

      setSuccess(true)
      setTimeout(() => router.push(`/companies/${companyId}`), 1200)
    } catch (e) {
      setError(String(e))
      setSaving(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6 text-white">
        {existingCompany ? `${existingCompany.name} — 決算期追加` : '決算データ入力'}
      </h1>

      {/* Company info */}
      {!existingCompany && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 mb-6">
          <h2 className="font-semibold text-slate-200 mb-4">銘柄情報</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">証券コード *</label>
              <input value={companyCode} onChange={e => setCompanyCode(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-blue-500 outline-none"
                placeholder="9267" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">銘柄名 *</label>
              <input value={companyName} onChange={e => setCompanyName(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-blue-500 outline-none"
                placeholder="例：ゲオホールディングス" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">業種（任意）</label>
              <input value={industry} onChange={e => setIndustry(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-blue-500 outline-none"
                placeholder="小売業" />
            </div>
          </div>
        </div>
      )}

      {/* Period info */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 mb-6">
        <h2 className="font-semibold text-slate-200 mb-4">決算期情報</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">決算期 *</label>
            <input value={period} onChange={e => setPeriod(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-blue-500 outline-none"
              placeholder="2025年3月期" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">期末日（ソート用）</label>
            <input type="date" value={periodEndDate} onChange={e => setPeriodEndDate(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-blue-500 outline-none" />
          </div>
        </div>
      </div>

      {/* Text paste and extract */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 mb-6">
        <h2 className="font-semibold text-slate-200 mb-2">決算短信テキスト貼り付け</h2>
        <p className="text-xs text-slate-400 mb-3">PDFをアップロードするか、テキストを貼り付けて「自動抽出」ボタンを押すと、財務数値を自動で抽出します。</p>
        <div className="mb-3">
          <input ref={fileInputRef} type="file" accept=".pdf" onChange={handlePdfUpload} className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={pdfLoading}
            className="bg-slate-600 hover:bg-slate-500 disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            {pdfLoading ? '読み込み中...' : '📄 PDFをアップロード'}
          </button>
          {rawText && <span className="ml-3 text-xs text-emerald-400">テキスト抽出済み</span>}
        </div>
        <textarea
          value={rawText}
          onChange={e => setRawText(e.target.value)}
          rows={15}
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-slate-100 text-sm font-mono focus:border-blue-500 outline-none resize-y"
          placeholder="ここに決算短信のテキストを貼り付けてください..."
        />
        <button
          onClick={handleExtract}
          className="mt-3 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          🔍 自動抽出
        </button>
        {extracted.size > 0 && (
          <p className="text-xs text-emerald-400 mt-2">{extracted.size}項目を自動抽出しました（緑色の項目）</p>
        )}
      </div>

      {/* Numeric fields */}
      {FIELD_GROUPS.map(group => (
        <div key={group.label} className="bg-slate-800 border border-slate-700 rounded-xl p-5 mb-4">
          <h2 className="font-semibold text-slate-200 mb-4">{group.label}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {group.fields.map(key => (
              <div key={key}>
                <label className="block text-xs mb-1 flex items-center gap-1">
                  <span className={extracted.has(key) ? 'text-emerald-400' : 'text-slate-400'}>
                    {FIELD_LABELS[key]}
                    {extracted.has(key) && ' ✓'}
                  </span>
                </label>
                <input
                  type="number"
                  value={fields[key]}
                  onChange={e => setFields(prev => ({ ...prev, [key]: e.target.value }))}
                  className={`w-full bg-slate-700 border rounded-lg px-3 py-2 text-white focus:outline-none text-sm ${
                    extracted.has(key) ? 'border-emerald-600 focus:border-emerald-400' :
                    fields[key] === '' ? 'border-slate-600 focus:border-blue-500' :
                    'border-slate-600 focus:border-blue-500'
                  }`}
                  placeholder="百万円単位"
                />
              </div>
            ))}
          </div>
        </div>
      ))}

      {error && <p className="text-red-400 text-sm mb-4 bg-red-900/30 rounded-lg px-4 py-3">{error}</p>}
      {success && <p className="text-emerald-400 text-sm mb-4 bg-emerald-900/30 rounded-lg px-4 py-3">保存しました！詳細画面に移動します...</p>}

      <div className="flex gap-3">
        <button
          onClick={handleSave}
          disabled={saving || success}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-8 py-3 rounded-lg font-medium transition-colors"
        >
          {saving ? '保存中...' : '💾 保存'}
        </button>
        <button onClick={() => router.back()} className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-3 rounded-lg transition-colors">
          キャンセル
        </button>
      </div>
    </div>
  )
}

export default function InputPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64 text-slate-400">読み込み中...</div>}>
      <InputPageContent />
    </Suspense>
  )
}
