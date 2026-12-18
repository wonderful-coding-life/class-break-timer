# Winterlude

겨울 풍경과 플립 시계로 구성한 반응형 SPA 타이머입니다.

```sh
npm run dev
```

배포용 빌드: `npm run build`. 결과물은 `dist/`에 생성됩니다.

- 우상단 Timer settings에서 시간(0–99)과 분(0–59)을 설정합니다.
- Start / Pause로 시작과 일시 정지, 왼쪽 화살표 버튼으로 초기화합니다.
- 5분, 15분, 60분 프리셋, 전체 화면, 종료 알림음이 제공됩니다.
- 스페이스바로 시작 / 일시 정지가 가능합니다.
- 브라우저가 백그라운드에 있어도 종료 시각을 기준으로 남은 시간을 계산합니다.
- 배경·폰트·아이콘·CSS·JavaScript는 모두 프로젝트에 포함되어 상대 경로로 불러옵니다. 하위 폴더 배포 및 오프라인에서도 동작합니다.
- 서버 없이 `index.html` 파일을 브라우저에서 직접 열어도 사용할 수 있습니다.

Vanilla JavaScript, CSS, Node.js로 구현했습니다. 외부 패키지 설치 없이 Node.js 20 이상에서 실행할 수 있습니다.

배경: built-in image_gen으로 생성한 `assets/winter-dolomites.png`. 프롬프트는 `assets/image-prompt.txt`에 기록했습니다.
