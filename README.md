# MIB Parser

네트워크 관리자를 위한 MIB(Management Information Base) 파싱 및 SNMP 테스트 데스크톱 애플리케이션

![Electron](https://img.shields.io/badge/Electron-40.x-47848F?logo=electron)
![React](https://img.shields.io/badge/React-19.x-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-4.5-3178C6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-38B2AC?logo=tailwindcss)

---

## 📋 목차

- [소개](#-소개)
- [주요 기능](#-주요-기능)
- [스크린샷](#-스크린샷)
- [기술 스택](#-기술-스택)
- [프로젝트 구조](#-프로젝트-구조)
- [설치 및 실행](#-설치-및-실행)
- [빌드 및 배포](#-빌드-및-배포)
- [사용 방법](#-사용-방법)
- [아키텍처](#-아키텍처)
- [라이선스](#-라이선스)

---

## 🎯 소개

**MIB Parser**는 네트워크 장비 제조사에서 제공하는 MIB 파일을 JSON 형식으로 변환하고, 변환된 데이터를 기반으로 SNMP 통신을 테스트할 수 있는 크로스 플랫폼 데스크톱 애플리케이션입니다.

### 왜 MIB Parser인가?

- **MIB 파일 분석의 어려움**: 텍스트 기반 MIB 파일은 읽기 어렵고, OID 구조를 파악하기 힘듭니다
- **SNMP 테스트의 복잡성**: 올바른 OID를 찾고 GET/WALK 명령을 테스트하려면 별도의 도구가 필요합니다
- **통합 솔루션 부재**: 파싱과 테스트를 한 곳에서 처리할 수 있는 GUI 도구가 드뭅니다

---

## ✨ 주요 기능

### 1. MIB 파싱 (Tab 1)

| 기능 | 설명 |
|------|------|
| **드래그 앤 드롭** | MIB 파일 또는 폴더를 드래그하여 쉽게 입력 |
| **자동 의존성 해결** | Import된 표준 MIB를 자동으로 탐색하고 로드 |
| **변환 모드** | 객체별 분리(Separate) 또는 단일 통합(Combined) JSON 출력 |
| **진행률 표시** | 실시간 파싱 진행 상황 표시 |
| **토스트 알림** | 성공/실패 결과를 시각적으로 알림 |

### 2. SNMP 테스트 (Tab 2)

| 기능 | 설명 |
|------|------|
| **OID 트리 뷰** | 파싱된 JSON을 계층적 트리 구조로 시각화 |
| **노드 정보 패널** | 선택된 OID의 Description과 Syntax 표시 |
| **타입별 버튼 활성화** | Scalar → GET만, Table/TableColumn → WALK만 |
| **SNMP v1/v2c/v3** | 모든 버전 지원 (USM 보안 포함) |
| **연결 테스트** | 장비 연결 상태 확인 |
| **결과 테이블** | SNMP 응답을 표 형식으로 표시 |
| **타임아웃 처리** | 5초 타임아웃 + 자동 재시도 |

---

## 📸 스크린샷

### MIB 파싱 탭
```
┌─────────────────────────────────────────────────────┐
│ [MIB 파싱] [SNMP 테스트]                            │
├─────────────────────────────────────────────────────┤
│  ┌─────────────────────┐  ┌─────────────────────┐  │
│  │ 입력 파일 목록      │  │ 출력 설정           │  │
│  │ ├ IPTIME-MIB.txt    │  │ 저장 경로: ~/Desktop│  │
│  │ └ IPTIME-ROUTER.txt │  │ 모드: 객체별 변환   │  │
│  └─────────────────────┘  └─────────────────────┘  │
│  [진행률 ████████████░░░ 80%]  [변환 시작]          │
└─────────────────────────────────────────────────────┘
```

### SNMP 테스트 탭
```
┌─────────────────────────────────────────────────────┐
│ HOST: 192.168.0.1    PORT: 161    v2c    public    │
├─────────────────────────────────────────────────────┤
│ OID Tree          │ Results Table                   │
│ ├ system          │ ┌────────────┬────────────────┐ │
│ │ ├ sysDescr     │ │ OID        │ Value          │ │
│ │ └ sysUpTime    │ ├────────────┼────────────────┤ │
│ ├ interfaces      │ │ 1.3.6.1... │ Linux router   │ │
│ └ ipTimeRouter    │ └────────────┴────────────────┘ │
│                   │                                 │
│ [Description Box] │ OID: 1.3.6.1...  [GET] [WALK]  │
└─────────────────────────────────────────────────────┘
```

---

## 🛠 기술 스택

### 프론트엔드
| 기술 | 버전 | 용도 |
|------|------|------|
| **React** | 19.x | UI 컴포넌트 |
| **TypeScript** | 4.5 | 타입 안전성 |
| **Tailwind CSS** | 4.x | 스타일링 |
| **Lucide React** | 0.5x | 아이콘 |

### 백엔드 (Main Process)
| 기술 | 버전 | 용도 |
|------|------|------|
| **Electron** | 40.x | 데스크톱 앱 프레임워크 |
| **net-snmp** | 3.26 | SNMP 통신 |
| **mib-parsing-core-lib** | 1.0 | MIB 파싱 엔진 (자체 개발) |

### 빌드 도구
| 기술 | 용도 |
|------|------|
| **Vite** | 번들링 및 개발 서버 |
| **Electron Forge** | 패키징 및 배포 |

---

## 📁 프로젝트 구조

```
mib-parser/
├── src/
│   ├── main.ts          # Electron Main Process
│   ├── preload.ts       # Context Bridge (IPC 노출)
│   ├── App.tsx          # React 메인 컴포넌트
│   ├── index.css        # Tailwind 스타일
│   └── types/
│       └── ipc.ts       # IPC 타입 정의
├── assets/
│   └── icons/           # 앱 아이콘
├── dist/                # 배포 파일
│   ├── macos/
│   ├── windows/
│   └── linux/
├── forge.config.ts      # Electron Forge 설정
├── vite.main.config.ts  # Vite (Main)
├── vite.preload.config.ts
├── vite.renderer.config.mjs
├── tailwind.config.js
└── package.json
```

### 핵심 파일 설명

| 파일 | 역할 |
|------|------|
| `src/main.ts` | Electron 메인 프로세스. IPC 핸들러, MIB 파싱, SNMP 통신 처리 |
| `src/preload.ts` | `contextBridge`를 통해 렌더러에 안전한 API 노출 |
| `src/App.tsx` | React 기반 UI. 탭 관리, 상태 관리, 사용자 인터랙션 |
| `src/types/ipc.ts` | Main-Renderer 간 통신 타입 정의 |

---

## 🚀 설치 및 실행

### 사전 요구사항

- **Node.js** 18.x 이상
- **npm** 또는 **yarn**
- **mib-parsing-core-lib** (로컬 의존성)

### 로컬 개발 환경 설정

```bash
# 1. 저장소 클론
git clone https://github.com/HoilRyu/mib-parser.git
cd mib-parser

# 2. mib-parsing-core-lib 클론 (상위 디렉토리에)
cd ..
git clone https://github.com/HoilRyu/mib-parsing-core-lib.git
cd mib-parsing-core-lib
npm install
npm run build
cd ../mib-parser

# 3. 의존성 설치
npm install

# 4. 개발 서버 실행
npm run dev
```

### 스크립트

| 명령어 | 설명 |
|--------|------|
| `npm run dev` | 개발 모드 실행 (Hot Reload) |
| `npm run start` | 개발 모드 실행 |
| `npm run package` | 앱 패키징 (배포 파일 미생성) |
| `npm run make` | 배포 파일 생성 |
| `npm run lint` | ESLint 실행 |

---

## 📦 빌드 및 배포

### 플랫폼별 빌드

```bash
# macOS (현재 환경)
npm run make -- --platform=darwin

# Windows
npm run make -- --platform=win32 --targets=@electron-forge/maker-zip

# Linux
npm run make -- --platform=linux --targets=@electron-forge/maker-zip
```

### 배포 파일 위치

빌드 후 `out/make/` 폴더에 생성됩니다:

```
out/make/
├── zip/
│   ├── darwin/arm64/MIB Parser-darwin-arm64-1.0.0.zip
│   ├── win32/arm64/MIB Parser-win32-arm64-1.0.0.zip
│   └── linux/arm64/MIB Parser-linux-arm64-1.0.0.zip
```

### Intel(x64) 빌드

```bash
npm run make -- --platform=darwin --arch=x64
npm run make -- --platform=win32 --arch=x64 --targets=@electron-forge/maker-zip
```

---

## 📖 사용 방법

### 1. MIB 파싱

1. **파일 추가**: "파일 추가" 또는 드래그 앤 드롭으로 MIB 파일 선택
2. **저장 경로 선택**: JSON 출력 위치 지정
3. **변환 모드 선택**:
   - `객체별 변환`: 모듈당 별도 JSON 파일 생성
   - `통합 변환`: 단일 JSON 파일로 병합
4. **변환 시작**: 버튼 클릭 후 진행률 확인

### 2. SNMP 테스트

1. **JSON 로드**: 파싱된 JSON 파일 불러오기
2. **연결 설정**:
   - Host/Port 입력
   - SNMP 버전 선택 (v1/v2c/v3)
   - 인증 정보 입력
3. **연결 테스트**: "Test" 버튼으로 연결 확인
4. **OID 선택**: 트리에서 조회할 OID 클릭
5. **쿼리 실행**:
   - **Scalar**: GET 버튼
   - **Table/TableColumn**: WALK 버튼

### 타입별 OID 호출 가이드

| 타입 | 명령어 | 설명 |
|------|--------|------|
| `Scalar` | GET | 단일 값 조회 (`.0` 자동 추가) |
| `Table` | WALK | 자동으로 첫 번째 TableColumn으로 전환 |
| `TableColumn` | WALK | 해당 컬럼의 모든 행 조회 |

---

## 🏗 아키텍처

### Electron IPC 통신 구조

```
┌─────────────────┐         ┌─────────────────┐
│  Renderer       │   IPC   │  Main Process   │
│  (React UI)     │◄───────►│  (Node.js)      │
├─────────────────┤         ├─────────────────┤
│ window.mibParser│         │ ipcMain.handle  │
│ .selectMibPath()│────────►│ 'mib:select'    │
│ .startParsing() │────────►│ 'mib:start'     │
│ .executeSnmp()  │────────►│ 'snmp:execute'  │
└─────────────────┘         └─────────────────┘
         │                          │
         │                          ▼
         │                  ┌───────────────┐
         │                  │mib-parsing-   │
         │                  │core-lib       │
         │                  └───────────────┘
         │                          │
         │                          ▼
         │                  ┌───────────────┐
         │                  │net-snmp       │
         │                  │(SNMP Client)  │
         │                  └───────────────┘
```

### 보안 설계

- **Context Isolation**: `contextIsolation: true`
- **Node Integration 비활성화**: `nodeIntegration: false`
- **Preload Script**: `contextBridge`를 통한 API 노출
- **Electron Fuses**: 보안 강화 옵션 활성화

### IPC API 목록

| 채널 | 방향 | 설명 |
|------|------|------|
| `mib:select` | Invoke | MIB 파일 선택 다이얼로그 |
| `mib:select-save` | Invoke | 저장 경로 선택 |
| `mib:select-json` | Invoke | JSON 파일 선택 |
| `mib:start-parsing` | Invoke | 파싱 시작 |
| `mib:parsing-progress` | Send | 진행률 전송 (Main→Renderer) |
| `snmp:load-json` | Invoke | JSON 로드 및 트리 변환 |
| `snmp:test-connection` | Invoke | SNMP 연결 테스트 |
| `snmp:execute` | Invoke | SNMP GET/WALK 실행 |

---

## 🔧 설정 파일

### Tailwind CSS (`index.css`)

```css
@import "tailwindcss";

@theme {
  --color-primary: #3B82F6;
  --color-bg-main: #0F172A;
  --color-bg-card: #1E293B;
  --color-text-main: #F8FAFC;
}
```

### Electron Forge (`forge.config.ts`)

주요 설정:
- **asar**: 패키징 옵션 (mib-parsing-core-lib unpack)
- **makers**: ZIP (모든 플랫폼)
- **plugins**: Vite, Fuses

---

## 📄 라이선스

MIT License

---

## 🤝 기여

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## 📞 문의

- **Author**: ryuhoil
- **Email**: ryuhoil90@gmail.com
