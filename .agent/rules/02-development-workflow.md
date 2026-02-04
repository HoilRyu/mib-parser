---
trigger: always_on
---

# 개발 워크플로우 (Development Workflow Cycle)

## Phase 1: 설계 및 가이드 (Design)
- **Trigger:** 기능 구현 시작 시.
- **[Required Skill]**: `@typescript-advanced-types`, `@writing-plans`
- **Action:**
  1.  **Plan Check:** `@writing-plans`를 참조하여 현재 구현할 단계가 `PLAN.md`와 일치하는지 확인.
  2.  **IPC Interface:** Main-Renderer 간 통신 데이터를 `@typescript-advanced-types`를 활용해 엄격한 인터페이스로 정의.

## Phase 2: 구현 (Implementation)
- **Action:** UI 퍼블리싱 -> 기능 연결 순서로 구현.
- **[Required Skill]**: `@react-best-practices`, `@tailwind-design-system`
  - **Renderer:** `@react-best-practices`를 준수하여 컴포넌트 분리 및 Hooks 설계.
  - **Styling:** `@tailwind-design-system`을 활용하여 `screen_1`, `screen_2`와 동일한 디자인 구현.

## Phase 3: 리뷰 및 검증 (Review)
- **Trigger:** 구현 완료 후.
- **[Required Skill]**: `@verification-before-completion`, `@requesting-code-review`
  - **Checklist:** `@verification-before-completion`으로 기능/UI/보안 점검 리스트 생성 및 확인.
  - **Self-Review:** `@requesting-code-review` 형식을 빌려 코드의 잠재적 문제점(메모리 누수, 리렌더링) 지적.
