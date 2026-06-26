-- 銘柄マスタ
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  code varchar(10) not null unique,
  name varchar(100) not null,
  industry varchar(100),
  created_at timestamp default now()
);

-- 決算データ（期別）
create table if not exists financial_periods (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  period varchar(20) not null,
  period_end_date date,

  -- P/L
  revenue numeric,
  cost_of_sales numeric,
  gross_profit numeric,
  sga_expenses numeric,
  operating_income numeric,
  ordinary_income numeric,
  net_income numeric,

  -- 販管費内訳
  personnel_expenses numeric,
  advertising_expenses numeric,
  rent_expenses numeric,
  depreciation numeric,
  other_sga numeric,

  -- B/S
  total_assets numeric,
  equity numeric,
  interest_bearing_debt numeric,
  inventory numeric,

  -- C/F
  operating_cf numeric,
  investing_cf numeric,
  financing_cf numeric,

  -- 1株あたり
  eps numeric,
  shares_outstanding numeric,

  raw_text text,
  created_at timestamp default now(),

  unique(company_id, period)
);

-- RLS (Row Level Security) - パブリックアクセス用（個人利用）
alter table companies enable row level security;
alter table financial_periods enable row level security;

create policy "Public access companies" on companies for all using (true) with check (true);
create policy "Public access periods" on financial_periods for all using (true) with check (true);
