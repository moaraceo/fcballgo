"""
keyword_expander.py
한국어 주제 → 영어 검색 키워드 확장
MVP: 규칙 기반 + 사전 방식 (LLM 없음)
추후 Claude API 연동 가능하도록 expand_keywords() 인터페이스 유지
"""

# 한국어 → 영어 단어 사전
KO_EN_DICT = {
    # 선수
    "손흥민": "Son Heung-min",
    "이강인": "Lee Kang-in",
    "김민재": "Kim Min-jae",
    "황희찬": "Hwang Hee-chan",
    "조현우": "Jo Hyeon-woo",
    "박지성": "Park Ji-sung",
    "차범근": "Cha Bum-kun",
    "호날두": "Cristiano Ronaldo",
    "메시": "Lionel Messi",
    "음바페": "Kylian Mbappe",
    "홀란드": "Erling Haaland",
    "살라": "Mohamed Salah",
    "케인": "Harry Kane",
    # 팀
    "토트넘": "Tottenham Hotspur",
    "맨유": "Manchester United",
    "맨시티": "Manchester City",
    "리버풀": "Liverpool",
    "아스날": "Arsenal",
    "첼시": "Chelsea",
    "바르셀로나": "Barcelona",
    "레알마드리드": "Real Madrid",
    "바이에른": "Bayern Munich",
    "유벤투스": "Juventus",
    "PSG": "Paris Saint-Germain",
    "국가대표": "Korea national football team",
    # 대회
    "챔피언스리그": "Champions League",
    "유로파리그": "Europa League",
    "프리미어리그": "Premier League",
    "라리가": "La Liga",
    "분데스리가": "Bundesliga",
    "세리에A": "Serie A",
    "월드컵": "World Cup",
    "유로": "Euro Championship",
    "아시안컵": "Asian Cup",
    "올림픽": "Olympics football",
    # 상황
    "이적설": "transfer news",
    "이적": "transfer",
    "계약": "contract",
    "계약연장": "contract extension",
    "결승": "final",
    "준결승": "semi-final",
    "결승전": "final match",
    "논란": "controversy",
    "판정": "referee decision",
    "VAR": "VAR decision",
    "퇴장": "red card",
    "골": "goal",
    "해트트릭": "hat trick",
    "부상": "injury",
    "복귀": "return from injury",
    "기자회견": "press conference",
    "인터뷰": "interview",
    "팬": "fans",
    "팬미팅": "fan meeting",
    "훈련": "training session",
    "연습": "training",
    "경기": "match",
    "시합": "match",
    "승리": "victory",
    "패배": "defeat",
    "무승부": "draw",
    "우승": "championship",
    "트로피": "trophy",
    "시즌": "season",
    "리그": "league",
    "축구": "football",
    "선수": "player",
    "감독": "manager",
    "코치": "coach",
    "심판": "referee",
    "스타디움": "stadium",
    "관중": "crowd",
    "응원": "support cheering",
}

# 축구 문맥 키워드 (항상 추가)
FOOTBALL_CONTEXT_KEYWORDS = [
    "football match highlights",
    "soccer stadium crowd",
    "football fans celebration",
]

# 조합 템플릿
TOPIC_TEMPLATES = [
    "{topic} football",
    "{topic} soccer",
    "{topic} football news",
]


def _translate_token(token: str) -> str:
    """단어 하나를 한국어 → 영어로 변환. 사전에 없으면 원문 반환."""
    return KO_EN_DICT.get(token, token)


def _translate_phrase(text: str) -> str:
    """
    공백 기준으로 분리 후 각 토큰 번역.
    예: '손흥민 이적설' → 'Son Heung-min transfer news'
    """
    tokens = text.strip().split()
    translated_tokens = [_translate_token(t) for t in tokens]
    return " ".join(translated_tokens)


def expand_keywords(topic: str) -> list:
    """
    주제 문자열을 받아 영어 검색 키워드 리스트 반환.

    Args:
        topic: 한국어 또는 영어 주제 (예: '손흥민 이적설')

    Returns:
        검색에 사용할 영어 키워드 리스트 (중복 제거됨)

    Note:
        추후 Claude API 기반으로 교체 가능하도록 인터페이스 유지.
        교체 시 이 함수의 시그니처(topic: str) → list 만 맞추면 됨.
    """
    translated = _translate_phrase(topic)

    keywords = [translated]

    # 템플릿 기반 조합 키워드
    for template in TOPIC_TEMPLATES:
        kw = template.format(topic=translated)
        keywords.append(kw)

    # 고정 축구 문맥 키워드
    keywords.extend(FOOTBALL_CONTEXT_KEYWORDS)

    # 중복 제거 (순서 유지)
    seen = set()
    result = []
    for kw in keywords:
        if kw not in seen:
            seen.add(kw)
            result.append(kw)

    return result


if __name__ == "__main__":
    # 간단 테스트
    test_topics = ["손흥민 이적설", "챔피언스리그 결승", "VAR 판정 논란"]
    for t in test_topics:
        print(f"\n주제: {t}")
        print("키워드:", expand_keywords(t))
