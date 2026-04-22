# fcballgo Pipeline Contract

세 프로그램은 서로 직접 import 하거나 호출하지 않고, 오직 `projects/{topic_slug}` 아래 파일로만 연결합니다.

## 폴더 구조

```text
fcballgo/
  datacollecter/
  photomake/
  videoeditor/
  projects/
    {topic_slug}/
      script/
        script.json
        script.txt
      assets/
        images/
        videos/
        metadata.json
      render/
        final.mp4
```

## 역할 분리

- `datacollecter`: 뉴스에서 대본을 만들고 `script/`만 저장
- `photomake`: `topic` 또는 `script.json`을 입력받아 `assets/`만 저장
- `videoeditor`: `script/`, `assets/`, 선택 오디오를 읽어 `render/final.mp4` 생성

## topic slug 규칙

- 기본 규칙은 소문자 + 하이픈(`-`) 기반
- 세 프로그램 모두 `topic_slug`를 같은 값으로 사용해야 함
- 한글 주제는 자동 로마자 변환 결과가 기대와 다를 수 있으므로, 정확한 슬러그가 필요하면 `topic_slug`를 명시적으로 넘기는 것을 권장

예시:

- `손흥민 이적설` -> `sonheungmin-ijeokseol` (자동 예시)
- 원하는 슬러그가 있다면 `son-heung-min-transfer`처럼 직접 지정 가능

## script.json 최소 필드

```json
{
  "topic": "손흥민 이적설",
  "topic_slug": "son-heung-min-transfer",
  "created_at": "2026-04-23T12:00:00Z",
  "script_text": "전체 대본 텍스트",
  "script_lines": ["장면 1", "장면 2"],
  "source": {}
}
```
