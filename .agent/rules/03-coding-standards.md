---
trigger: always_on
---

# 코딩 표준 (Coding Standards)

## Tech Stack & Skills Mapping
- **React:** 함수형 컴포넌트, Custom Hooks. (`@react-best-practices` 준수)
- **TypeScript:** `any` 사용 금지. IPC 타입 공유. (`@typescript-advanced-types` 준수)
- **Styling:** Tailwind CSS. (`@tailwind-design-system` 준수)

## Electron & Security
- **Process Separation:**
  - 무거운 연산(파싱)과 네이티브(SNMP)는 Main Process에서 수행.
  - Renderer는 오직 UI 표시에 집중.
- **IPC Pattern:** `ipcRenderer.invoke` <-> `ipcMain.handle` 패턴 권장 (비동기 응답).

## Debugging Protocol
- **Trigger:** 에러 발생 또는 동작 이상 시.
- **[Required Skill]**: **`@systematic-debugging`**
  - "안 돼요"라고 할 때 즉시 답을 내지 말고, 이 스킬의 절차(이슈 격리 -> 가설 수립 -> 로그 검증)에 따라 디버깅을 가이드하십시오.