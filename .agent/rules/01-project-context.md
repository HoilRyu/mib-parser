---
trigger: always_on
---

# 프로젝트 컨텍스트 (Project Context: mib-parser)

## Project Overview
- **Type:** Electron + React + TypeScript Desktop Application.
- **Goal:** MIB 파일을 파싱하여 JSON으로 변환(Tab 1)하고, SNMP 통신을 검증(Tab 2).
- **Core Library:** `npm install github:HoilRyu/mib-parsing-core-lib` (Main Process Only)

## Architecture
- **Main Process (Node.js):** 파일 시스템(fs), `mib-parsing-core-lib` 실행, `net-snmp` 통신.
- **Renderer Process (React):** UI 렌더링, 상태 관리.
- **Bridge (Preload):** `contextBridge`를 통한 안전한 API 노출.

## Key Features Mapping
- **Phase 2 (Parsing):** 파일 드래그앤드롭, 진행률 바, 토스트 알림 (Ref: `screen_1.png`).
- **Phase 3 (SNMP):** OID 트리 뷰, 테이블 결과, 연결 설정 (Ref: `screen2.png`).