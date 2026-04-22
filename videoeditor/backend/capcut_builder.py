"""
pyCapCut 기반 CapCut 드래프트 빌더
이미지, 자막, 나레이션을 지정한 시간에 배치합니다.
"""

import os
from typing import List, Optional
from pydantic import BaseModel

try:
    import pycapcut as cc
    PYCAPCUT_AVAILABLE = True
except ImportError:
    PYCAPCUT_AVAILABLE = False


# ──────────────────────────────────────────────
# Data Models
# ──────────────────────────────────────────────

class ImageItem(BaseModel):
    file_path: str           # 업로드된 이미지 절대경로
    start: str               # 예: "0s", "2.5s"
    duration: str            # 예: "3s"
    scale: float = 1.0       # 크기 배율
    position_x: float = 0.0  # 가로 위치 (-1 ~ 1)
    position_y: float = 0.0  # 세로 위치 (-1 ~ 1)
    animation_in: Optional[str] = None   # 입장 애니메이션 이름 (선택)


class SubtitleItem(BaseModel):
    text: str
    start: str               # 예: "0s"
    duration: str            # 예: "2s"
    font_size: int = 8       # pyCapCut 폰트 사이즈 단위
    color: List[float] = [1.0, 1.0, 1.0, 1.0]  # RGBA (0~1)
    position_y: float = -0.8  # 하단 자막 위치


class NarrationItem(BaseModel):
    file_path: str
    start: str = "0s"
    volume: float = 1.0      # 0.0 ~ 1.0
    fade_in_duration: float = 0.0   # 초 단위
    fade_out_duration: float = 0.0  # 초 단위


class SrtSubtitleConfig(BaseModel):
    file_path: str
    font_size: int = 8
    color: List[float] = [1.0, 1.0, 1.0, 1.0]
    position_y: float = -0.8


class ProjectBuildRequest(BaseModel):
    project_name: str
    width: int = 1920
    height: int = 1080
    capcut_drafts_path: str
    images: List[ImageItem] = []
    subtitles: List[SubtitleItem] = []
    srt: Optional[SrtSubtitleConfig] = None
    narration: Optional[NarrationItem] = None


# ──────────────────────────────────────────────
# Builder
# ──────────────────────────────────────────────

def build_capcut_project(config: ProjectBuildRequest) -> dict:
    """
    pyCapCut을 사용해 CapCut 드래프트를 생성합니다.
    생성된 드래프트는 config.capcut_drafts_path 폴더에 저장됩니다.
    """
    if not PYCAPCUT_AVAILABLE:
        raise RuntimeError("pycapcut 패키지가 설치되지 않았습니다. pip install pycapcut")

    drafts_path = config.capcut_drafts_path
    if not os.path.isdir(drafts_path):
        raise ValueError(f"CapCut 드래프트 경로가 존재하지 않습니다: {drafts_path}")

    # 드래프트 폴더 연결 및 신규 프로젝트 생성
    draft_folder = cc.DraftFolder(drafts_path)
    script = draft_folder.create_draft(
        config.project_name,
        width=config.width,
        height=config.height
    )

    # ── 이미지 트랙 ──────────────────────────────
    if config.images:
        script.add_track(cc.TrackType.video, "images")
        for img in config.images:
            _check_file(img.file_path)
            clip = cc.ClipSettings(
                scale=img.scale,
            )
            seg = cc.VideoSegment(
                img.file_path,
                cc.trange(img.start, img.duration),
                clip_settings=clip,
            )
            # 위치 키프레임 (0ms 시점에 고정 위치)
            if img.position_x != 0.0 or img.position_y != 0.0:
                seg.add_keyframe(
                    cc.KeyframeProperty.position,
                    "0s",
                    [img.position_x, img.position_y]
                )
            script.add_segment(seg, "images")

    # ── 자막 텍스트 트랙 ──────────────────────────
    if config.subtitles:
        script.add_track(cc.TrackType.text, "subtitles")
        for sub in config.subtitles:
            style = cc.TextStyle(
                size=sub.font_size,
                color=sub.color,
            )
            clip = cc.ClipSettings(
                position_y=sub.position_y
            )
            seg = cc.TextSegment(
                sub.text,
                cc.trange(sub.start, sub.duration),
                style=style,
                clip_settings=clip,
            )
            script.add_segment(seg, "subtitles")

    # ── SRT 파일 자막 임포트 ──────────────────────
    if config.srt:
        _check_file(config.srt.file_path)
        script.add_track(cc.TrackType.text, "srt_subtitles")
        style = cc.TextStyle(
            size=config.srt.font_size,
            color=config.srt.color,
        )
        clip = cc.ClipSettings(position_y=config.srt.position_y)
        script.import_srt(
            config.srt.file_path,
            track_name="srt_subtitles",
            time_offset="0s",
            text_style=style,
            clip_settings=clip,
        )

    # ── 나레이션 오디오 트랙 ─────────────────────
    if config.narration:
        _check_file(config.narration.file_path)
        duration_str = _get_audio_duration_str(config.narration.file_path)
        script.add_track(cc.TrackType.audio, "narration")
        seg = cc.AudioSegment(
            config.narration.file_path,
            cc.trange(config.narration.start, duration_str),
        )
        # 볼륨 키프레임 설정
        if config.narration.volume != 1.0:
            seg.add_keyframe("0s", config.narration.volume)

        script.add_segment(seg, "narration")

    script.save()
    return {
        "status": "success",
        "project_name": config.project_name,
        "drafts_path": drafts_path,
        "message": f"CapCut 드래프트 '{config.project_name}' 생성 완료!\nCapCut에서 확인하세요."
    }


# ──────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────

def _check_file(path: str):
    if not os.path.isfile(path):
        raise FileNotFoundError(f"파일을 찾을 수 없습니다: {path}")


def _get_audio_duration_str(file_path: str) -> str:
    """오디오 파일의 재생 시간을 '초s' 형태로 반환합니다."""
    try:
        from mutagen import File as MutagenFile
        audio = MutagenFile(file_path)
        if audio and audio.info:
            seconds = audio.info.length
            return f"{seconds:.3f}s"
    except Exception:
        pass

    # fallback: ffprobe
    try:
        import subprocess, json
        result = subprocess.run(
            ["ffprobe", "-v", "quiet", "-print_format", "json",
             "-show_streams", file_path],
            capture_output=True, text=True, timeout=10
        )
        data = json.loads(result.stdout)
        duration = float(data["streams"][0]["duration"])
        return f"{duration:.3f}s"
    except Exception:
        pass

    # 최종 fallback: 60초
    return "60s"
