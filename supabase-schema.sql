-- ============================================================
-- Web3 Security News — Supabase Schema
-- Supabase Dashboard > SQL Editor에 아래 SQL을 붙여넣고 실행하세요.
-- ============================================================

-- 1. incidents 테이블 생성
CREATE TABLE IF NOT EXISTS public.incidents (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  original_url  TEXT          NOT NULL,
  source        TEXT          NOT NULL CHECK (source IN ('X', 'Website')),
  title         TEXT          NOT NULL,
  lost_amount   TEXT          NOT NULL DEFAULT '미확인',
  attack_vector TEXT          NOT NULL DEFAULT 'Other',
  summary_kr    TEXT          NOT NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- 2. 인덱스 (필터링 성능)
CREATE INDEX IF NOT EXISTS idx_incidents_attack_vector
  ON public.incidents (attack_vector);

CREATE INDEX IF NOT EXISTS idx_incidents_created_at
  ON public.incidents (created_at DESC);

-- 3. Row Level Security 설정
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;

-- 모든 사용자가 읽을 수 있도록 허용 (공개 데이터)
CREATE POLICY "Anyone can read incidents"
  ON public.incidents
  FOR SELECT
  USING (true);

-- Service Role Key를 가진 서버만 insert 가능 (anon은 불가)
-- (service_role은 RLS를 우회하므로 별도 정책 불필요)

-- 4. 샘플 데이터 (선택)
-- INSERT INTO public.incidents (original_url, source, title, lost_amount, attack_vector, summary_kr)
-- VALUES (
--   'https://blocksec.com/sample',
--   'Website',
--   'ExampleDeFi 프로토콜 Flash Loan 공격으로 $4.8M 피해',
--   '$4.8M',
--   'Flash Loan',
--   '1. 핵심 원인: 가격 오라클 조작 취약점\n2. 공격 방법: 플래시 론으로 대규모 유동성을 빌려 슬리피지를 유발\n3. 피해 규모: $4.8M 상당의 ETH 및 USDC 손실'
-- );
