# 한글 학습지

아이들(10살·7살) 한글 쓰기 학습지를 만들어 US Letter로 인쇄하는 웹앱(PWA). 앱 주소: https://seanicho.github.io/family-korean-learning-app/

## 실행
```bash
npm install
npm run dev            # http://localhost:5173
npm run dev -- --host  # 같은 Wi-Fi의 폰에서 열기
npm test               # 배치 계산 테스트
npm run build          # dist/ 생성
```

## 기능 (v0.1)
- 아이별 탭(7살/10살), 설정은 브라우저에 자동 저장
- 한 줄에 하나씩 글자·낱말 입력, 또는 교재 1-1권 자모·낱말 목록 불러오기
- 칸 구성: 진한 본보기 → **점선 따라쓰기 칸** → **빈칸** (개수 조절)
- 점선 스타일: 가운데 선 점선 / 테두리 점선 / 연한 글씨
- 칸 크기, 십자 보조선, 이름·날짜 칸, 도장 칸
- 한 아이 또는 두 아이 학습지 한꺼번에 인쇄 (`?print=both`로 열면 인쇄 영역이 미리 채워짐)

## 점선 글자 원리
`src/lib/dots.ts`: 글자를 캔버스에 그리고 → 세선화(Zhang-Suen)로 뼈대를 뽑고 → 짧은 잔가지를 지운 뒤 → 뼈대를 따라 일정 간격으로 점을 찍는다. 글꼴은 Noto Sans KR(OFL).
