# INU 공지사항 앱 (Incheon National University Notice App)

## Overview

인천대학교 학생들을 위한 공지사항 앱. 인하공지와 유사한 디자인으로, AI 에이전트 기능이 통합된 공지사항 관리 앱.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/inu-notice)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: OpenAI via Replit AI Integrations (gpt-5.4)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Features

1. **공지사항 목록/상세**: 카테고리별 필터링 (학사일정, 장학, 취업/창업, 행사/공모전, 일반), 검색, 조회수 추적
2. **AI 채팅 에이전트**: GPT-5.4 기반 AI가 공지사항 검색, 분석, To-do 생성 지원. 채팅 히스토리 전체 저장
3. **To-do 리스트**: 공지에서 자동 생성 또는 수동 추가, 우선순위/마감일 관리
4. **알림 트리거**: 키워드/카테고리 기반 알림 설정 (on/off 토글)
5. **북마크**: 공지사항 저장 및 관리
6. **인증 시스템**: JWT 기반 로그인/회원가입 (이메일, 비밀번호, 이름, 학과, 학번), 로그인 상태 유지 옵션, 프로필 수정

## Architecture

```
artifacts/
  inu-notice/   # React+Vite frontend (previewPath: /)
  api-server/   # Express API server (previewPath: /api)

lib/
  db/          # PostgreSQL + Drizzle ORM schema
  api-spec/    # OpenAPI spec (source of truth)
  api-client-react/  # Generated React Query hooks
  api-zod/     # Generated Zod validation schemas
  integrations-openai-ai-server/  # OpenAI SDK wrapper
  integrations-openai-ai-react/   # OpenAI React hooks
```

## DB Schema

- `notices` - 공지사항 (category, isImportant, viewCount, etc.)
- `chat_sessions` - AI 채팅 세션
- `chat_messages` - 채팅 메시지 (role: user/assistant, relatedNoticeIds)
- `todos` - 할일 목록 (priority, dueDate, sourceNoticeId)
- `triggers` - 알림 트리거 (keyword, category, isActive)
- `bookmarks` - 북마크된 공지

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
- API server: `pnpm --filter @workspace/api-server run dev`
- Frontend: `pnpm --filter @workspace/inu-notice run dev`

## Important Notes

- `lib/api-spec/package.json` codegen script includes a fix to overwrite `lib/api-zod/src/index.ts` after orval runs (prevents duplicate export errors)
- INU Blue color: #1B4AAF (primary brand color)
- Korean-first UI with Noto Sans KR font
