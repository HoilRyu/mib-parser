---
trigger: always_on
---

# 디자인 시스템 가이드 (Design System Guidelines)

## Reference Assets
구현 시 아래 이미지를 반드시 참조하십시오.
- **Parsing Tab:** `.agent/plan/stitch/mib_parsing_tab/screen_1.png`
- **SNMP Tab:** `.agent/plan/stitch/snmp_test_tab/screen2.png`

## Implementation with `@tailwind-design-system`
UI 구현 시 `@tailwind-design-system` 스킬을 활용하여 아래 가이드를 준수하십시오.

## Color Palette (Extracted)
| Role | Hex Code | Tailwind Class |
| :--- | :--- | :--- |
| **Primary** | `#3B82F6` | `bg-blue-500` |
| **Background** | `#0F172A` / `#1F2937` | `bg-slate-900` |
| **Card/Panel** | `#1E293B` | `bg-slate-800` |
| **Text Main** | `#F8FAFC` | `text-slate-50` |
| **Success** | `#22C55E` | `text-green-500` |

## Component Specs
- **Input:** `bg-slate-900 border-slate-700 focus:ring-blue-500`
- **Button:** `bg-blue-500 hover:bg-blue-600 text-white rounded-md px-4 py-2 transition-all`
- **List Item:** `hover:bg-slate-700/50 cursor-pointer p-3 rounded`