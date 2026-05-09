-- 공개 목록에서 숨김 처리 (관리자만 카드에서 흐리게 표시)
alter table public.incidents
  add column if not exists hidden boolean not null default false;

comment on column public.incidents.hidden is 'true면 일반 사용자 목록·상세에서 제외, 관리자는 목록에서 흐리게 표시';
