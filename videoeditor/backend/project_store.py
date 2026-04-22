from __future__ import annotations

import json
import subprocess
from pathlib import Path


def get_projects_root() -> Path:
    return Path(__file__).resolve().parents[2] / "projects"


def get_project_paths(topic_slug: str) -> dict:
    root = get_projects_root() / topic_slug
    return {
        "topic_slug": topic_slug,
        "root": root,
        "script_dir": root / "script",
        "script_json": root / "script" / "script.json",
        "script_txt": root / "script" / "script.txt",
        "assets_dir": root / "assets",
        "images_dir": root / "assets" / "images",
        "videos_dir": root / "assets" / "videos",
        "metadata_json": root / "assets" / "metadata.json",
        "render_dir": root / "render",
        "final_mp4": root / "render" / "final.mp4",
        "subtitles_srt": root / "render" / "subtitles.srt",
    }


def load_project(topic_slug: str) -> dict:
    project = get_project_paths(topic_slug)
    if not project["root"].exists():
        raise FileNotFoundError(f"프로젝트를 찾을 수 없습니다: {project['root']}")
    if not project["script_json"].exists():
        raise FileNotFoundError(f"script.json을 찾을 수 없습니다: {project['script_json']}")

    script_data = json.loads(project["script_json"].read_text(encoding="utf-8"))
    metadata = {}
    if project["metadata_json"].exists():
        metadata = json.loads(project["metadata_json"].read_text(encoding="utf-8"))

    images = sorted([p for p in project["images_dir"].glob("*") if p.is_file()]) if project["images_dir"].exists() else []
    videos = sorted([p for p in project["videos_dir"].glob("*") if p.is_file()]) if project["videos_dir"].exists() else []

    return {
        "paths": project,
        "script": script_data,
        "metadata": metadata,
        "images": images,
        "videos": videos,
    }


def extract_script_lines(script_data: dict) -> list[str]:
    lines = script_data.get("script_lines")
    if isinstance(lines, list) and lines:
        return [str(line).strip() for line in lines if str(line).strip()]

    text = str(script_data.get("script_text") or "").strip()
    return [line.strip() for line in text.splitlines() if line.strip()]


def ensure_render_dir(paths: dict) -> None:
    paths["render_dir"].mkdir(parents=True, exist_ok=True)


def get_media_duration(file_path: Path) -> float:
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "quiet",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(file_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(result.stdout.strip())


def write_srt(lines: list[str], total_duration: float, output_path: Path) -> None:
    clip_count = max(len(lines), 1)
    clip_duration = total_duration / clip_count
    blocks = []

    for idx, line in enumerate(lines or [""]):
        start = idx * clip_duration
        end = (idx + 1) * clip_duration
        blocks.append(f"{idx + 1}\n{_fmt_srt_time(start)} --> {_fmt_srt_time(end)}\n{line}\n")

    output_path.write_text("\n".join(blocks), encoding="utf-8")


def _fmt_srt_time(seconds: float) -> str:
    millis = int(round(seconds * 1000))
    hours, remainder = divmod(millis, 3600 * 1000)
    minutes, remainder = divmod(remainder, 60 * 1000)
    secs, millis = divmod(remainder, 1000)
    return f"{hours:02}:{minutes:02}:{secs:02},{millis:03}"
