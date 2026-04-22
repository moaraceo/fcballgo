from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path


_CHOSEONG = [
    "g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "",
    "j", "jj", "ch", "k", "t", "p", "h",
]
_JUNGSEONG = [
    "a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae",
    "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i",
]
_JONGSEONG = [
    "", "k", "k", "ks", "n", "nj", "nh", "t", "l", "lk", "lm", "lb",
    "ls", "lt", "lp", "lh", "m", "p", "ps", "t", "t", "ng", "t",
    "t", "k", "t", "p", "h",
]


def _romanize_hangul_char(ch: str) -> str:
    code = ord(ch)
    if not (0xAC00 <= code <= 0xD7A3):
        return ch

    syllable_index = code - 0xAC00
    choseong = syllable_index // 588
    jungseong = (syllable_index % 588) // 28
    jongseong = syllable_index % 28
    return (
        _CHOSEONG[choseong]
        + _JUNGSEONG[jungseong]
        + _JONGSEONG[jongseong]
    )


def slugify_topic(text: str) -> str:
    romanized = "".join(_romanize_hangul_char(ch) for ch in text.strip().lower())
    normalized = unicodedata.normalize("NFKD", romanized).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", normalized).strip("-")
    return slug or "topic"


def get_repo_root() -> Path:
    return Path(__file__).resolve().parents[1]


def get_projects_root() -> Path:
    return get_repo_root() / "projects"


def resolve_project(topic: str, topic_slug: str | None = None) -> dict:
    slug = topic_slug or slugify_topic(topic)
    root = get_projects_root() / slug
    return {
        "topic": topic,
        "topic_slug": slug,
        "root": root,
        "script_dir": root / "script",
        "assets_dir": root / "assets",
        "images_dir": root / "assets" / "images",
        "videos_dir": root / "assets" / "videos",
        "metadata_file": root / "assets" / "metadata.json",
        "script_json": root / "script" / "script.json",
    }


def ensure_project_asset_dirs(project: dict) -> None:
    project["images_dir"].mkdir(parents=True, exist_ok=True)
    project["videos_dir"].mkdir(parents=True, exist_ok=True)


def load_script_input(script_path: str) -> dict:
    data = json.loads(Path(script_path).read_text(encoding="utf-8"))
    topic = (data.get("topic") or "").strip()
    topic_slug = (data.get("topic_slug") or "").strip()
    if not topic:
        raise ValueError("script.json에 topic 필드가 필요합니다.")
    return {
        "topic": topic,
        "topic_slug": topic_slug or slugify_topic(topic),
        "data": data,
    }
