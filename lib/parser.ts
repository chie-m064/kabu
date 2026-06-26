export type ExtractedData = {
  revenue?: number
  cost_of_sales?: number
  gross_profit?: number
  sga_expenses?: number
  operating_income?: number
  ordinary_income?: number
  net_income?: number
  personnel_expenses?: number
  advertising_expenses?: number
  rent_expenses?: number
  depreciation?: number
  other_sga?: number
  total_assets?: number
  equity?: number
  interest_bearing_debt?: number
  inventory?: number
  operating_cf?: number
  investing_cf?: number
  financing_cf?: number
  eps?: number
  shares_outstanding?: number
}

function parseNumber(s: string): number {
  return parseFloat(s.replace(/[,，\s]/g, ''))
}

function matchFirst(text: string, patterns: RegExp[]): number | undefined {
  for (const p of patterns) {
    const m = text.match(p)
    if (m) return parseNumber(m[1])
  }
  return undefined
}

export function extractFinancialData(text: string): ExtractedData {
  const result: ExtractedData = {}

  result.revenue = matchFirst(text, [
    /売上高\s*([0-9,，]+)/,
    /営業収益\s*([0-9,，]+)/,
    /営業収入合計\s*([0-9,，]+)/,
    /売上収益\s*([0-9,，]+)/,
  ])

  result.cost_of_sales = matchFirst(text, [
    /売上原価\s*([0-9,，]+)/,
    /営業原価\s*([0-9,，]+)/,
  ])

  result.gross_profit = matchFirst(text, [
    /売上総利益\s*([0-9,，]+)/,
    /粗利益\s*([0-9,，]+)/,
  ])

  result.sga_expenses = matchFirst(text, [
    /販売費及び一般管理費\s*([0-9,，]+)/,
    /販管費\s*([0-9,，]+)/,
    /販売費・一般管理費\s*([0-9,，]+)/,
  ])

  result.operating_income = matchFirst(text, [
    /営業利益\s*([0-9,，]+)/,
    /営業損失\s*([0-9,，]+)/,
  ])

  result.ordinary_income = matchFirst(text, [
    /経常利益\s*([0-9,，]+)/,
    /経常損失\s*([0-9,，]+)/,
  ])

  result.net_income = matchFirst(text, [
    /親会社株主に帰属する当期純利益\s*([0-9,，]+)/,
    /当期純利益\s*([0-9,，]+)/,
    /当期純損失\s*([0-9,，]+)/,
    /親会社株主に帰属する当期純損失\s*([0-9,，]+)/,
  ])

  result.personnel_expenses = matchFirst(text, [
    /人件費\s*([0-9,，]+)/,
    /給与[・及び]+手当\s*([0-9,，]+)/,
  ])

  result.advertising_expenses = matchFirst(text, [
    /広告宣伝費\s*([0-9,，]+)/,
    /広告費\s*([0-9,，]+)/,
  ])

  result.rent_expenses = matchFirst(text, [
    /賃借料\s*([0-9,，]+)/,
    /地代家賃\s*([0-9,，]+)/,
  ])

  result.depreciation = matchFirst(text, [
    /減価償却費\s*([0-9,，]+)/,
    /減価償却\s*([0-9,，]+)/,
  ])

  result.total_assets = matchFirst(text, [
    /資産合計\s*([0-9,，]+)/,
    /総資産\s*([0-9,，]+)/,
  ])

  result.equity = matchFirst(text, [
    /純資産合計\s*([0-9,，]+)/,
    /自己資本\s*([0-9,，]+)/,
    /株主資本合計\s*([0-9,，]+)/,
  ])

  result.interest_bearing_debt = matchFirst(text, [
    /有利子負債\s*([0-9,，]+)/,
    /借入金合計\s*([0-9,，]+)/,
  ])

  result.inventory = matchFirst(text, [
    /棚卸資産\s*([0-9,，]+)/,
    /商品及び製品\s*([0-9,，]+)/,
    /商品\s*([0-9,，]+)/,
  ])

  result.operating_cf = matchFirst(text, [
    /営業活動によるキャッシュ・フロー\s*([△\-]?[0-9,，]+)/,
    /営業CF\s*([△\-]?[0-9,，]+)/,
  ])

  result.investing_cf = matchFirst(text, [
    /投資活動によるキャッシュ・フロー\s*([△\-]?[0-9,，]+)/,
    /投資CF\s*([△\-]?[0-9,，]+)/,
  ])

  result.financing_cf = matchFirst(text, [
    /財務活動によるキャッシュ・フロー\s*([△\-]?[0-9,，]+)/,
    /財務CF\s*([△\-]?[0-9,，]+)/,
  ])

  result.eps = matchFirst(text, [
    /1株当たり当期純利益\s*([△\-]?[0-9,，.]+)/,
    /１株当たり当期純利益\s*([△\-]?[0-9,，.]+)/,
    /EPS\s*([△\-]?[0-9,，.]+)/,
  ])

  result.shares_outstanding = matchFirst(text, [
    /発行済株式数[（(].*[）)]\s*([0-9,，]+)/,
    /発行済株式総数\s*([0-9,，]+)/,
  ])

  // Handle △ (Japanese minus sign)
  for (const key of Object.keys(result) as (keyof ExtractedData)[]) {
    // already numbers from parseNumber, but △ might not be caught
  }

  // Clean undefined
  for (const key of Object.keys(result) as (keyof ExtractedData)[]) {
    if (result[key] === undefined) delete result[key]
  }

  return result
}
