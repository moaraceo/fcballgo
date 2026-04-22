"""
pexels_client.py
Pexels API 호출 담당: 이미지 검색, 영상 검색, 페이지네이션, rate limit 대응
"""

import time
import requests

PHOTOS_API_URL = "https://api.pexels.com/v1/search"
VIDEOS_API_URL = "https://api.pexels.com/videos/search"

# 요청 사이 최소 대기 시간 (초) - rate limit 대응
REQUEST_DELAY = 0.5


class PexelsClient:
    def __init__(self, api_key: str):
        if not api_key:
            raise ValueError("PEXELS_API_KEY가 비어있습니다. .env 파일을 확인하세요.")
        self.session = requests.Session()
        self.session.headers.update({"Authorization": api_key})

    def _get(self, url: str, params: dict) -> dict:
        """공통 GET 요청. 실패 시 명확한 에러 출력."""
        try:
            resp = self.session.get(url, params=params, timeout=15)
            resp.raise_for_status()
            return resp.json()
        except requests.exceptions.HTTPError as e:
            status = e.response.status_code if e.response else "unknown"
            if status == 401:
                raise RuntimeError("API 키가 유효하지 않습니다. PEXELS_API_KEY를 확인하세요.")
            elif status == 429:
                raise RuntimeError("Pexels API rate limit 초과. 잠시 후 다시 시도하세요.")
            else:
                raise RuntimeError(f"API 요청 실패 (HTTP {status}): {e}")
        except requests.exceptions.ConnectionError:
            raise RuntimeError("네트워크 연결 실패. 인터넷 연결을 확인하세요.")
        except requests.exceptions.Timeout:
            raise RuntimeError("API 요청 시간 초과 (15초). 재시도하세요.")

    def search_photos(self, query: str, total: int) -> list:
        """
        이미지 검색. total 개수만큼 수집 (페이지네이션 자동 처리).

        Returns:
            list of dict: 각 항목은 Pexels photo 객체
        """
        results = []
        seen_ids = set()
        page = 1
        per_page = min(total, 80)  # Pexels 최대 per_page = 80

        print(f"  [이미지] '{query}' 검색 중...")

        while len(results) < total:
            data = self._get(PHOTOS_API_URL, {
                "query": query,
                "per_page": per_page,
                "page": page,
            })
            photos = data.get("photos", [])
            if not photos:
                break

            for photo in photos:
                pid = photo.get("id")
                if pid and pid not in seen_ids:
                    seen_ids.add(pid)
                    results.append(photo)
                if len(results) >= total:
                    break

            # 다음 페이지가 없으면 종료
            if not data.get("next_page"):
                break

            page += 1
            time.sleep(REQUEST_DELAY)

        print(f"  [이미지] '{query}' → {len(results)}개 수집")
        return results[:total]

    def search_videos(self, query: str, total: int) -> list:
        """
        영상 검색. total 개수만큼 수집 (페이지네이션 자동 처리).

        Returns:
            list of dict: 각 항목은 Pexels video 객체
        """
        results = []
        seen_ids = set()
        page = 1
        per_page = min(total, 80)

        print(f"  [영상] '{query}' 검색 중...")

        while len(results) < total:
            data = self._get(VIDEOS_API_URL, {
                "query": query,
                "per_page": per_page,
                "page": page,
            })
            videos = data.get("videos", [])
            if not videos:
                break

            for video in videos:
                vid = video.get("id")
                if vid and vid not in seen_ids:
                    seen_ids.add(vid)
                    results.append(video)
                if len(results) >= total:
                    break

            if not data.get("next_page"):
                break

            page += 1
            time.sleep(REQUEST_DELAY)

        print(f"  [영상] '{query}' → {len(results)}개 수집")
        return results[:total]

    def get_best_photo_url(self, photo: dict) -> str:
        """이미지에서 가장 좋은 화질 URL 반환 (large2x → large → original 순)."""
        src = photo.get("src", {})
        return src.get("large2x") or src.get("large") or src.get("original", "")

    def get_best_video_file(self, video: dict) -> dict | None:
        """
        영상에서 최적 파일 선택.
        우선순위: mp4 형식 중 hd → sd → 첫 번째 파일
        """
        files = video.get("video_files", [])
        if not files:
            return None

        # mp4만 필터
        mp4_files = [f for f in files if "mp4" in f.get("file_type", "")]
        if not mp4_files:
            mp4_files = files  # mp4 없으면 전체 대상

        # hd 우선
        hd = [f for f in mp4_files if f.get("quality") == "hd"]
        if hd:
            # 해상도 높은 순 정렬
            hd.sort(key=lambda f: (f.get("width", 0) * f.get("height", 0)), reverse=True)
            return hd[0]

        # sd
        sd = [f for f in mp4_files if f.get("quality") == "sd"]
        if sd:
            sd.sort(key=lambda f: (f.get("width", 0) * f.get("height", 0)), reverse=True)
            return sd[0]

        return mp4_files[0]
