# 김효태 ♥ 김나경 모바일 청첩장

2027년 3월 27일(토) 오후 4시 30분 · 평택 티웨딩홀 본관 5층 투게더홀

- 배포 주소: https://khyot0105-crypto.github.io/wedding/
- 바른손카드(letterB) 레퍼런스의 구조·색·여백을 그대로 살려 만든 정적 페이지입니다.

## 사진 교체 방법 (가장 많이 하실 일)

`assets/` 안의 파일 이름만 그대로 유지해서 덮어쓰면 됩니다. 코드는 고치지 않아도 됩니다.

| 파일 | 쓰이는 곳 | 권장 비율 |
| --- | --- | --- |
| `assets/hero.jpg` | 표지 아치 사진 | 세로 3:4 (예: 900 × 1200) |
| `assets/gallery-1.jpg` | 갤러리 1번 | 세로 3:4 (예: 760 × 1013) |
| `assets/gallery-2.jpg` | 갤러리 2번 | 세로 3:4 |
| `assets/gallery-3.jpg` | 갤러리 3번 | 세로 3:4 |
| `assets/gallery-4.jpg` | 갤러리 4번 | 세로 3:4 |
| `assets/og-image.jpg` | 카카오톡·문자 공유 썸네일 | 가로 1200 × 630 |

- 갤러리 사진을 늘리거나 줄이려면 `index.html`의 `.gallery-track` 안에 `<button class="gallery-item">`을 복사해서 추가하면 됩니다. `script.js` 위쪽의 `GALLERY` 배열에도 같은 파일을 추가하면 라이트박스(크게 보기)와 장수 표시가 함께 맞춰집니다.
- 사진은 `assets/`에 넣은 뒤 용량을 줄여 두면(가로 800~900px, JPEG 품질 80 정도) 손님 폰에서 빨리 열립니다.

## 다른 내용 바꾸기

- 문구·이름·날짜·계좌·주소: `index.html`
- 달력에서 표시하는 예식일: `script.js`의 `buildCalendar()` 안 `weddingDate`(현재 27)
- 디데이 기준 시각: `script.js` 맨 위 `WEDDING` (현재 2027-03-27T16:30:00+09:00)
- 지도: 네이버 Dynamic Map(NCP Maps, `script.js`의 `MAP` 설정 — `provider: 'naver'`, `naverKeyId`에 ncpKeyId)으로 그립니다. NCP 콘솔의 Web 서비스 URL에 `https://khyot0105-crypto.github.io`가 등록되어 있어야 하며, 키는 공개되어도 되는 Client ID만 쓰고 Client Secret은 프론트엔드에 넣지 않습니다. 네이버 지도가 뜨지 않으면 Leaflet + OpenStreetMap으로 자동 대체되고, `assets/location-map.png`는 그마저 실패할 때의 대체 이미지입니다.
- 캐시: `style.css`·`script.js`·`bgm.mp3`를 고치면 `index.html`의 `?v=...` 문자열도 함께 올려야 방문자에게 바로 반영됩니다(현재 `20261212t`).
- 배경음악: `assets/bgm.mp3`를 같은 이름으로 교체
- 색·글꼴·여백: `style.css` 맨 위 `:root` 변수

## 캘린더 저장 · 연락처 보기

- **캘린더에 저장**: `assets/wedding.ics`를 엽니다(카카오톡 인앱에서는 아래 'Google 캘린더로 저장' 링크를 쓰면 확실합니다). 일정 파일에는 일시·장소·URL과 알림 2개(1주일 전, 하루 전)가 들어 있습니다. 예식 정보가 바뀌면 `assets/wedding.ics`의 `DTSTART`/`DTEND`/`SUMMARY`/`LOCATION`과 `index.html`에 있는 Google 캘린더 링크(`calendar.google.com/calendar/render?...`)를 함께 고쳐 주세요.
- **연락처 보기**: `index.html`의 `#contactsModal` 안 `.cm-row`에서 역할·이름·`tel:`/`sms:` 번호를 고칩니다. 신랑측 3명, 신부측 2명이 들어 있습니다.

## 배포

`main` 브랜치에 push하면 GitHub Pages가 자동으로 다시 올립니다(1~2분).

```bash
git add -A && git commit -m "내용 수정" && git push
```
