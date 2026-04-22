"""
collector.py
수집 흐름 총괄: 키워드별 검색 → 필터/정렬 → 다운로드 → 메타데이터 저장
"""

import os
import json
import time
import requests
from datetime import datetime, timezone

from pexels_client import PexelsClient
from project_paths import ensure_project_asset_dirs

# 다운로드 청크 크기 (bytes)
CHUNK_SIZE = 1024 * 64  # 64KB
# 다운로드 실패 시 재시도 횟수
DOWNLOAD_RETRIES = 2
def _filter_photos(photos: list) -> list:
    """
    필터링 + 정렬:
    1. 세로형(portrait) 우선 (height > width)
    2. 해상도 높은 순
    """
    portrait = [p for p in photos if p.get("height", 0) > p.get("width", 0)]
    landscape = [p for p in photos if p.get("height", 0) <= p.get("width", 0)]

    def _area(p):
        return p.get("width", 0) * p.get("height", 0)

    portrait.sort(key=_area, reverse=True)
    landscape.sort(key=_area, reverse=True)
    return portrait + landscape


def _filter_videos(videos: list, max_duration: int = 15) -> list:
    """
    필터링 + 정렬:
    1. 15초 이하 우선
    2. 세로형 우선
    3. 해상도 높은 순
    """
    short = [v for v in videos if v.get("duration", 999) <= max_duration]
    long_ = [v for v in videos if v.get("duration", 999) > max_duration]

    def _sort_key(v):
        portrait_score = 1 if v.get("height", 0) > v.get("width", 0) else 0
        area = v.get("width", 0) * v.get("height", 0)
        return (portrait_score, area)

    short.sort(key=_sort_key, reverse=True)
    long_.sort(key=_sort_key, reverse=True)
    return short + long_


def _download_file(url: str, dest_path: str) -> bool:
    """
    파일 다운로드. 실패 시 False 반환 (skip 처리).
    재시도 DOWNLOAD_RETRIES회 수행.
    """
    for attempt in range(1, DOWNLOAD_RETRIES + 2):
        try:
            resp = requests.get(url, stream=True, timeout=30)
            resp.raise_for_status()
            with open(dest_path, "wb") as f:
                for chunk in resp.iter_content(chunk_size=CHUNK_SIZE):
                    if chunk:
                        f.write(chunk)
            return True
        except Exception as e:
            if attempt <= DOWNLOAD_RETRIES:
                print(f"    재시도 {attempt}/{DOWNLOAD_RETRIES}: {e}")
                time.sleep(1)
            else:
                print(f"    다운로드 실패 (skip): {e}")
                return False
    return False


class Collector:
    def __init__(self, api_key: str):
        self.client = PexelsClient(api_key)

    def run(self, project: dict, keywords: list, n_images: int, n_videos: int):
        """
        메인 실행:
        1. 키워드별 Pexels 검색
        2. 중복 제거 + 필터/정렬
        3. 다운로드
        4. 메타데이터 저장
        """
        ensure_project_asset_dirs(project)

        print(f"\n출력 폴더: {project['assets_dir']}")
        print(f"키워드: {keywords}\n")

        # ── 1. 이미지 수집 ──────────────────────────────────────────
        all_photos = []
        seen_photo_ids = set()
        # 키워드별로 조금씩 나눠 검색 (총량 초과 시 자연히 잘림)
        per_kw = max(1, (n_images * 2) // len(keywords))  # 여유분 2배 수집 후 정렬
        for kw in keywords:
            photos = self.client.search_photos(kw, per_kw)
            for p in photos:
                if p["id"] not in seen_photo_ids:
                    seen_photo_ids.add(p["id"])
                    all_photos.append(p)

        all_photos = _filter_photos(all_photos)[:n_images]
        print(f"\n이미지 {len(all_photos)}개 다운로드 시작...")

        photo_metadata = []
        for i, photo in enumerate(all_photos, start=1):
            filename = f"img_{i:03d}.jpg"
            dest = os.path.join(project["images_dir"], filename)
            url = self.client.get_best_photo_url(photo)

            print(f"  [{i:03d}/{len(all_photos):03d}] {filename} ...", end=" ", flush=True)
            ok = _download_file(url, dest)
            if ok:
                print("완료")
                photo_metadata.append({
                    "filename": filename,
                    "source": "pexels",
                    "pexels_id": photo.get("id"),
                    "width": photo.get("width"),
                    "height": photo.get("height"),
                    "original_url": photo.get("url"),
                    "download_url": url,
                    "photographer": photo.get("photographer"),
                    "downloaded_at": datetime.now(timezone.utc).isoformat(),
                })
            else:
                # 다운로드 실패한 파일 정리
                if os.path.exists(dest):
                    os.remove(dest)

        # ── 2. 영상 수집 ──────────────────────────────────────────
        all_videos = []
        seen_video_ids = set()
        per_kw_v = max(1, (n_videos * 2) // len(keywords))
        for kw in keywords:
            videos = self.client.search_videos(kw, per_kw_v)
            for v in videos:
                if v["id"] not in seen_video_ids:
                    seen_video_ids.add(v["id"])
                    all_videos.append(v)

        all_videos = _filter_videos(all_videos)[:n_videos]
        print(f"\n영상 {len(all_videos)}개 다운로드 시작...")

        video_metadata = []
        for i, video in enumerate(all_videos, start=1):
            filename = f"vid_{i:03d}.mp4"
            dest = os.path.join(project["videos_dir"], filename)
            best_file = self.client.get_best_video_file(video)

            if not best_file:
                print(f"  [{i:03d}] 영상 파일 없음 (skip)")
                continue

            url = best_file.get("link", "")
            print(f"  [{i:03d}/{len(all_videos):03d}] {filename} ...", end=" ", flush=True)
            ok = _download_file(url, dest)
            if ok:
                print("완료")
                video_metadata.append({
                    "filename": filename,
                    "source": "pexels",
                    "pexels_id": video.get("id"),
                    "width": video.get("width"),
                    "height": video.get("height"),
                    "duration": video.get("duration"),
                    "original_url": video.get("url"),
                    "download_url": url,
                    "photographer": video.get("user", {}).get("name"),
                    "downloaded_at": datetime.now(timezone.utc).isoformat(),
                })
            else:
                if os.path.exists(dest):
                    os.remove(dest)

        # ── 3. 메타데이터 저장 ────────────────────────────────────
        metadata = {
            "topic": project["topic"],
            "topic_slug": project["topic_slug"],
            "keywords": keywords,
            "images": photo_metadata,
            "videos": video_metadata,
        }
        meta_path = project["metadata_file"]
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(metadata, f, ensure_ascii=False, indent=2)

        # ── 4. 결과 요약 ─────────────────────────────────────────
        print("\n" + "=" * 50)
        print(f"완료!")
        print(f"  이미지: {len(photo_metadata)}개 → {project['images_dir']}")
        print(f"  영상:   {len(video_metadata)}개 → {project['videos_dir']}")
        print(f"  메타데이터: {meta_path}")
        print("=" * 50)
