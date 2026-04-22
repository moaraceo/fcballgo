# 축구 쇼츠 미디어 수집기

Pexels API를 사용해 축구 관련 이미지·영상을 자동 수집하고, 항상 `../projects/{topic_slug}/assets/` 아래에 저장하는 CLI 도구.

## 파일 구조

```
photomake/
├── main.py              # CLI 진입점
├── keyword_expander.py  # 한국어 → 영어 키워드 확장
├── pexels_client.py     # Pexels API 호출
├── collector.py         # 필터링, 다운로드, 메타데이터 저장
├── requirements.txt
├── project_paths.py     # projects 경로/slug 처리
├── .env                 # API 키 (직접 생성)
└── .env.example         # API 키 템플릿
```

## 설치

### 1. Python 버전 확인 (3.10 이상 권장)

```bash
python --version
```

### 2. 의존성 설치

```bash
pip install -r requirements.txt
```

### 3. API 키 설정

1. [Pexels API 페이지](https://www.pexels.com/api/)에서 무료 API 키 발급
2. `.env.example`을 복사해 `.env` 생성

```bash
cp .env.example .env
```

3. `.env` 파일 열어 API 키 입력

```
PEXELS_API_KEY=여기에_발급받은_키_입력
```

## 실행

### 기본 실행

```bash
python main.py --topic "손흥민 이적설"
```

### slug 직접 지정

```bash
python main.py --topic "손흥민 이적설" --topic-slug "son-heung-min-transfer"
```

### datacollecter의 script.json 사용

```bash
python main.py --script ../projects/son-heung-min-transfer/script/script.json
```

### 옵션 전체

| 옵션 | 기본값 | 설명 |
|------|--------|------|
| `--topic` | 없음 | 수집 주제 |
| `--topic-slug` | 자동 생성 | 공통 프로젝트 slug |
| `--script` | 없음 | datacollecter가 만든 `script.json` 경로 |
| `--images` | 10 | 수집할 이미지 수 |
| `--videos` | 5 | 수집할 영상 수 |
| `--keywords` | 자동 생성 | 직접 검색 키워드 지정 |

## 출력 구조

```text
projects/
└── son-heung-min-transfer/
    └── assets/
        ├── images/
        │   ├── img_001.jpg
        │   ├── img_002.jpg
        │   └── ...
        ├── videos/
        │   ├── vid_001.mp4
        │   ├── vid_002.mp4
        │   └── ...
        └── metadata.json
```

## metadata.json 예시

```json
{
  "topic": "손흥민 이적설",
  "topic_slug": "son-heung-min-transfer",
  "keywords": [
    "Son Heung-min transfer news",
    "Son Heung-min transfer news football",
    ...
  ],
  "images": [
    {
      "filename": "img_001.jpg",
      "source": "pexels",
      "pexels_id": 12345678,
      "width": 1080,
      "height": 1920,
      "original_url": "https://www.pexels.com/photo/...",
      "download_url": "https://images.pexels.com/...",
      "photographer": "John Doe",
      "downloaded_at": "2026-04-23T10:00:00+00:00"
    }
  ],
  "videos": [
    {
      "filename": "vid_001.mp4",
      "source": "pexels",
      "pexels_id": 87654321,
      "width": 1080,
      "height": 1920,
      "duration": 12,
      "original_url": "https://www.pexels.com/video/...",
      "download_url": "https://player.vexels.com/...",
      "photographer": "Jane Doe",
      "downloaded_at": "2026-04-23T10:01:00+00:00"
    }
  ]
}
```

## 테스트 예시

```bash
# 직접 주제 지정
python main.py --topic "손흥민 이적설" --topic-slug "son-heung-min-transfer"

# script.json 기반 실행
python main.py --script ../projects/son-heung-min-transfer/script/script.json --images 12 --videos 6
```

## 자주 묻는 문제

**Q: `PEXELS_API_KEY가 설정되지 않았습니다` 오류**
→ `.env` 파일이 존재하는지, API 키가 올바르게 입력됐는지 확인

**Q: 이미지가 요청한 수보다 적게 다운로드됨**
→ Pexels 검색 결과가 부족한 경우 정상. 더 일반적인 주제를 사용하면 결과가 늘어남

**Q: 영상 다운로드가 느림**
→ Pexels 영상은 파일이 크므로 네트워크 속도에 따라 시간이 걸릴 수 있음

## Pexels 무료 API 제한

- 월 25,000회 요청
- 시간당 200회 요청
- 상업적 이용 시 Pexels 이용약관 준수 필요
