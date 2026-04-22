"""
main.py
축구 쇼츠용 이미지·영상 수집기 - CLI 진입점

사용법:
  python main.py --topic "손흥민 이적설" --topic-slug "son-heung-min-transfer"
  python main.py --script ../projects/son-heung-min-transfer/script/script.json
"""

import sys
import argparse
from dotenv import load_dotenv
import os

from keyword_expander import expand_keywords
from collector import Collector
from project_paths import load_script_input, resolve_project


def parse_args():
    parser = argparse.ArgumentParser(
        description="축구 쇼츠용 이미지·영상 수집기 (Pexels API)",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
예시:
  python main.py --topic "손흥민 이적설"
  python main.py --topic "손흥민 이적설" --topic-slug "son-heung-min-transfer"
  python main.py --script ../projects/son-heung-min-transfer/script/script.json
        """,
    )
    parser.add_argument(
        "--topic",
        help="수집 주제 (한국어/영어 모두 가능). 예: '손흥민 이적설'",
    )
    parser.add_argument(
        "--topic-slug",
        help="projects 폴더에서 공통으로 사용할 slug. 예: son-heung-min-transfer",
    )
    parser.add_argument(
        "--script",
        help="datacollecter가 생성한 script.json 경로",
    )
    parser.add_argument(
        "--images",
        type=int,
        default=10,
        help="수집할 이미지 수 (기본값: 10)",
    )
    parser.add_argument(
        "--videos",
        type=int,
        default=5,
        help="수집할 영상 수 (기본값: 5)",
    )
    parser.add_argument(
        "--keywords",
        nargs="*",
        help="직접 검색 키워드를 지정할 때 사용",
    )
    return parser.parse_args()


def main():
    # .env 로드
    load_dotenv()

    api_key = os.getenv("PEXELS_API_KEY", "").strip()
    if not api_key:
        print("[오류] PEXELS_API_KEY가 설정되지 않았습니다.")
        print("  → .env 파일에 PEXELS_API_KEY=your_key_here 를 추가하세요.")
        print("  → API 키 발급: https://www.pexels.com/api/")
        sys.exit(1)

    args = parse_args()

    if not args.topic and not args.script:
        print("[오류] --topic 또는 --script 중 하나는 반드시 필요합니다.")
        sys.exit(1)

    if args.images < 1 or args.videos < 1:
        print("[오류] --images와 --videos는 1 이상이어야 합니다.")
        sys.exit(1)

    try:
        if args.script:
            script_input = load_script_input(args.script)
            topic = script_input["topic"]
            project = resolve_project(topic, args.topic_slug or script_input["topic_slug"])
        else:
            topic = args.topic.strip()
            project = resolve_project(topic, args.topic_slug)
    except Exception as e:
        print(f"[오류] 입력 해석 실패: {e}")
        sys.exit(1)

    print("=" * 50)
    print("축구 쇼츠 미디어 수집기")
    print("=" * 50)
    print(f"주제:   {topic}")
    print(f"슬러그: {project['topic_slug']}")
    print(f"이미지: {args.images}개")
    print(f"영상:   {args.videos}개")
    print(f"저장:   {project['assets_dir']}/")
    print("=" * 50)

    # 키워드 확장
    print("\n[1/3] 키워드 확장 중...")
    keywords = args.keywords or expand_keywords(topic)
    print(f"  → {keywords}")

    # 수집 + 다운로드
    print("\n[2/3] Pexels 검색 및 다운로드 중...")
    try:
        collector = Collector(api_key=api_key)
        collector.run(
            project=project,
            keywords=keywords,
            n_images=args.images,
            n_videos=args.videos,
        )
    except RuntimeError as e:
        print(f"\n[오류] {e}")
        sys.exit(1)
    except KeyboardInterrupt:
        print("\n\n사용자가 중단했습니다.")
        sys.exit(0)

    print("\n[3/3] 완료!")


if __name__ == "__main__":
    main()
