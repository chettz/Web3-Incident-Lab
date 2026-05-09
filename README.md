# Web3 Security News

Web3 해킹 사고를 AI(GPT-4o-mini)가 자동으로 한국어로 번역·요약하여 제공하는 보안 인시던트 분석 플랫폼.

## 기술 스택

| 역할 | 기술 |
|------|------|
| 프레임워크 | Next.js 15 (App Router) |
| 스타일 | Tailwind CSS + daisyUI |
| DB | Supabase (PostgreSQL) |
| AI | OpenAI GPT-4o-mini |
| 스크래핑 | Cheerio |

## 빠른 시작

### 1. 패키지 설치

```bash
npm install
```

### 2. 환경변수 설정

```bash
cp .env.local.example .env.local
# .env.local 파일을 열고 각 키를 입력
```

### 3. Supabase 스키마 생성

Supabase Dashboard → SQL Editor에서 `supabase-schema.sql` 내용을 실행합니다.

### 4. 개발 서버 실행

```bash
npm run dev
```

http://localhost:3000 접속

## 핵심 페이지

| URL | 설명 |
|-----|------|
| `/` | 인시던트 목록 (필터 포함) |
| `/ai-translate` | 백오피스 — URL 입력 → AI 분석 → DB 저장 |
| `/api/fetch-incident` | POST API (url 파라미터) |

## API 사용법

```bash
curl -X POST http://localhost:3000/api/fetch-incident \
  -H "Content-Type: application/json" \
  -d '{"url": "https://blocksec.com/security-incident/..."}'
```

### 응답 예시

```json
{
  "id": "uuid...",
  "title": "ExampleDeFi 플래시 론 공격으로 $4.8M 피해",
  "message": "성공적으로 저장되었습니다."
}
```

## 디자인 시스템

- **색상**: 흑백 그레이스케일 기반, 포인트 컬러는 `accent` (blue-600), `danger` (red-600)
- **컴포넌트**: `card-minimal`, `btn-minimal`, `input-minimal`, `badge-vector` 등 유틸리티 클래스로 통일
- **폰트**: Inter (Google Fonts)

## 주의사항

- X(트위터) URL은 로그인이 필요한 경우 스크래핑이 실패할 수 있습니다.
  → 트윗 내용을 복사하여 블로그 포스트로 게시된 URL을 사용하는 것을 권장합니다.
- `SUPABASE_SERVICE_ROLE_KEY`는 절대 클라이언트에 노출하지 마세요.
