"""
CapCut 자동화 웹앱 - FastAPI 백엔드
"""

import os
import uuid
import json
import shutil
import httpx
import subprocess
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from capcut_builder import (
    ProjectBuildRequest,
    ImageItem,
    SubtitleItem,
    NarrationItem,
    SrtSubtitleConfig,
    build_capcut_project,
    PYCAPCUT_AVAILABLE,
)
from project_store import (
    ensure_render_dir,
    extract_script_lines,
    get_media_duration,
    load_project,
    write_srt,
)

# ──────────────────────────────────────────────
# App Setup
# ──────────────────────────────────────────────

app = FastAPI(title="CapCut Automator", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

SETTINGS_FILE = Path(__file__).parent / "settings.json"


# ──────────────────────────────────────────────
# Settings (CapCut 경로 저장)
# ──────────────────────────────────────────────

def load_settings() -> dict:
    if SETTINGS_FILE.exists():
        return json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
    return {"capcut_drafts_path": ""}


def save_settings(data: dict):
    SETTINGS_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


class SettingsPayload(BaseModel):
    capcut_drafts_path: str
    elevenlabs_api_key: Optional[str] = None


@app.get("/api/settings")
def get_settings():
    s = load_settings()
    # API 키는 마스킹하여 반환 (앞 8자만 노출)
    key = s.get("elevenlabs_api_key", "")
    if key:
        s["elevenlabs_api_key_masked"] = key[:8] + "..." + key[-4:]
    return s


@app.post("/api/settings")
def update_settings(payload: SettingsPayload):
    settings = load_settings()
    settings["capcut_drafts_path"] = payload.capcut_drafts_path
    if payload.elevenlabs_api_key is not None:
        settings["elevenlabs_api_key"] = payload.elevenlabs_api_key
    save_settings(settings)
    result = {k: v for k, v in settings.items() if k != "elevenlabs_api_key"}
    result["status"] = "saved"
    return result


# ──────────────────────────────────────────────
# ElevenLabs TTS
# ──────────────────────────────────────────────

ELEVENLABS_BASE = "https://api.elevenlabs.io/v1"


def _get_elevenlabs_key() -> str:
    key = load_settings().get("elevenlabs_api_key", "")
    if not key:
        raise HTTPException(400, "ElevenLabs API 키가 설정되지 않았습니다. 설정에서 입력해주세요.")
    return key


@app.get("/api/tts/voices")
async def list_voices():
    """ElevenLabs 사용 가능한 목소리 목록 반환"""
    api_key = _get_elevenlabs_key()
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(
            f"{ELEVENLABS_BASE}/voices",
            headers={"xi-api-key": api_key},
        )
    if resp.status_code != 200:
        raise HTTPException(resp.status_code, f"ElevenLabs 오류: {resp.text}")
    data = resp.json()
    voices = [
        {
            "voice_id": v["voice_id"],
            "name": v["name"],
            "category": v.get("category", ""),
            "description": v.get("description", ""),
            "preview_url": v.get("preview_url", ""),
            "labels": v.get("labels", {}),
        }
        for v in data.get("voices", [])
    ]
    return {"voices": voices}


class TtsRequest(BaseModel):
    text: str
    voice_id: str = "21m00Tcm4TlvDq8ikWAM"  # Rachel (기본값)
    model_id: str = "eleven_multilingual_v2"
    stability: float = 0.5
    similarity_boost: float = 0.75
    style: float = 0.0
    use_speaker_boost: bool = True


class RenderFromProjectRequest(BaseModel):
    topic_slug: str
    width: int = 1080
    height: int = 1920
    fps: int = 30
    audio_path: Optional[str] = None


@app.post("/api/tts/generate")
async def generate_tts(req: TtsRequest):
    """텍스트를 음성으로 변환하고 uploads 폴더에 저장 후 경로 반환"""
    if not req.text.strip():
        raise HTTPException(400, "변환할 텍스트를 입력해주세요.")

    api_key = _get_elevenlabs_key()

    payload = {
        "text": req.text,
        "model_id": req.model_id,
        "voice_settings": {
            "stability": req.stability,
            "similarity_boost": req.similarity_boost,
            "style": req.style,
            "use_speaker_boost": req.use_speaker_boost,
        },
    }

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(
            f"{ELEVENLABS_BASE}/text-to-speech/{req.voice_id}",
            headers={
                "xi-api-key": api_key,
                "Content-Type": "application/json",
                "Accept": "audio/mpeg",
            },
            json=payload,
        )

    if resp.status_code != 200:
        raise HTTPException(resp.status_code, f"ElevenLabs 오류: {resp.text[:200]}")

    file_id = str(uuid.uuid4())
    save_path = UPLOAD_DIR / f"{file_id}.mp3"
    save_path.write_bytes(resp.content)

    # 텍스트 앞 20자로 파일명 생성
    short_text = req.text[:20].replace(" ", "_").replace("\n", "_")
    filename = f"tts_{short_text}.mp3"

    return {
        "file_id": file_id,
        "filename": filename,
        "path": str(save_path),
        "size": len(resp.content),
        "preview_url": f"/uploads/{file_id}.mp3",
    }


# ──────────────────────────────────────────────
# 파일 업로드
# ──────────────────────────────────────────────

@app.post("/api/upload/image")
async def upload_image(file: UploadFile = File(...)):
    """이미지 파일 업로드 (jpg, png, gif 등)"""
    allowed = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"}
    ext = Path(file.filename).suffix.lower()
    if ext not in allowed:
        raise HTTPException(400, f"지원하지 않는 형식: {ext}")

    file_id = str(uuid.uuid4())
    save_path = UPLOAD_DIR / f"{file_id}{ext}"
    content = await file.read()
    save_path.write_bytes(content)

    return {
        "file_id": file_id,
        "filename": file.filename,
        "path": str(save_path),
        "size": len(content),
    }


@app.post("/api/upload/audio")
async def upload_audio(file: UploadFile = File(...)):
    """나레이션 오디오 파일 업로드 (mp3, wav, m4a 등)"""
    allowed = {".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg"}
    ext = Path(file.filename).suffix.lower()
    if ext not in allowed:
        raise HTTPException(400, f"지원하지 않는 형식: {ext}")

    file_id = str(uuid.uuid4())
    save_path = UPLOAD_DIR / f"{file_id}{ext}"
    content = await file.read()
    save_path.write_bytes(content)

    return {
        "file_id": file_id,
        "filename": file.filename,
        "path": str(save_path),
        "size": len(content),
    }


@app.post("/api/upload/srt")
async def upload_srt(file: UploadFile = File(...)):
    """SRT 자막 파일 업로드"""
    if not file.filename.lower().endswith(".srt"):
        raise HTTPException(400, "SRT 파일만 업로드 가능합니다.")

    file_id = str(uuid.uuid4())
    save_path = UPLOAD_DIR / f"{file_id}.srt"
    content = await file.read()
    save_path.write_bytes(content)

    return {
        "file_id": file_id,
        "filename": file.filename,
        "path": str(save_path),
    }


# ──────────────────────────────────────────────
# 프로젝트 빌드
# ──────────────────────────────────────────────

@app.post("/api/build")
def build_project(request: ProjectBuildRequest):
    """
    CapCut 드래프트 생성 메인 엔드포인트.
    capcut_drafts_path가 비어있으면 settings.json의 값을 사용합니다.
    """
    if not request.capcut_drafts_path:
        settings = load_settings()
        drafts_path = settings.get("capcut_drafts_path", "")
        if not drafts_path:
            raise HTTPException(
                400,
                "CapCut 드래프트 경로를 설정해주세요. (설정 > CapCut 경로)"
            )
        request = request.model_copy(update={"capcut_drafts_path": drafts_path})

    try:
        result = build_capcut_project(request)
        return result
    except FileNotFoundError as e:
        raise HTTPException(404, str(e))
    except ValueError as e:
        raise HTTPException(400, str(e))
    except RuntimeError as e:
        raise HTTPException(500, str(e))
    except Exception as e:
        raise HTTPException(500, f"빌드 실패: {e}")


def _build_render_command(
    media_files: List[Path],
    output_path: Path,
    subtitles_path: Path,
    width: int,
    height: int,
    fps: int,
    clip_duration: float,
    audio_path: Optional[Path] = None,
) -> List[str]:
    command = ["ffmpeg", "-y"]
    filter_parts = []
    concat_inputs = []

    for idx, media_path in enumerate(media_files):
        suffix = media_path.suffix.lower()
        if suffix in {".jpg", ".jpeg", ".png", ".webp", ".bmp"}:
            command.extend(["-loop", "1", "-t", f"{clip_duration:.3f}", "-i", str(media_path)])
        else:
            command.extend(["-stream_loop", "-1", "-t", f"{clip_duration:.3f}", "-i", str(media_path)])

        filter_parts.append(
            f"[{idx}:v]scale={width}:{height}:force_original_aspect_ratio=decrease,"
            f"pad={width}:{height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps={fps},format=yuv420p[v{idx}]"
        )
        concat_inputs.append(f"[v{idx}]")

    if audio_path:
        command.extend(["-i", str(audio_path)])

    filter_parts.append(f"{''.join(concat_inputs)}concat=n={len(media_files)}:v=1:a=0[base]")
    escaped_subtitles = str(subtitles_path).replace("\\", "\\\\").replace(":", "\\:")
    filter_parts.append(
        "[base]subtitles="
        f"'{escaped_subtitles}':force_style='FontName=Noto Sans,FontSize=18,PrimaryColour=&H00FFFFFF&,"
        "OutlineColour=&H00000000&,BorderStyle=1,Outline=2,Shadow=0,Alignment=2,MarginV=120'"
        "[vout]"
    )

    command.extend(["-filter_complex", ";".join(filter_parts), "-map", "[vout]"])
    if audio_path:
        command.extend(["-map", f"{len(media_files)}:a", "-c:a", "aac", "-shortest"])

    command.extend(["-c:v", "libx264", "-pix_fmt", "yuv420p", str(output_path)])
    return command


@app.get("/api/projects/{topic_slug}")
def get_project(topic_slug: str):
    try:
        project = load_project(topic_slug)
        script_lines = extract_script_lines(project["script"])
        return {
            "topic_slug": topic_slug,
            "topic": project["script"].get("topic", ""),
            "script_json": str(project["paths"]["script_json"]),
            "assets_dir": str(project["paths"]["assets_dir"]),
            "render_dir": str(project["paths"]["render_dir"]),
            "images": [str(path) for path in project["images"]],
            "videos": [str(path) for path in project["videos"]],
            "script_lines": script_lines,
        }
    except FileNotFoundError as e:
        raise HTTPException(404, str(e))


@app.post("/api/render/from-project")
def render_from_project(request: RenderFromProjectRequest):
    try:
        project = load_project(request.topic_slug)
        paths = project["paths"]
        ensure_render_dir(paths)

        script_lines = extract_script_lines(project["script"])
        media_files = project["images"] or project["videos"]
        if not media_files:
            raise HTTPException(400, "assets/images 또는 assets/videos에 미디어가 없습니다.")

        audio_path = Path(request.audio_path).expanduser() if request.audio_path else None
        if audio_path and not audio_path.is_file():
            raise HTTPException(404, f"오디오 파일을 찾을 수 없습니다: {audio_path}")

        total_duration = get_media_duration(audio_path) if audio_path else max(len(script_lines), len(media_files), 1) * 2.5
        clip_count = max(len(script_lines), 1)
        selected_media = [media_files[idx % len(media_files)] for idx in range(clip_count)]
        clip_duration = total_duration / clip_count

        write_srt(script_lines or [project["script"].get("topic", request.topic_slug)], total_duration, paths["subtitles_srt"])
        command = _build_render_command(
            media_files=selected_media,
            output_path=paths["final_mp4"],
            subtitles_path=paths["subtitles_srt"],
            width=request.width,
            height=request.height,
            fps=request.fps,
            clip_duration=clip_duration,
            audio_path=audio_path,
        )

        subprocess.run(command, check=True, capture_output=True, text=True)
        return {
            "status": "success",
            "topic_slug": request.topic_slug,
            "final_mp4": str(paths["final_mp4"]),
            "render_dir": str(paths["render_dir"]),
            "clips": clip_count,
            "duration": total_duration,
        }
    except subprocess.CalledProcessError as e:
        detail = e.stderr.strip() or e.stdout.strip() or str(e)
        raise HTTPException(500, f"ffmpeg 렌더 실패: {detail}")
    except FileNotFoundError as e:
        raise HTTPException(404, str(e))


# ──────────────────────────────────────────────
# 상태 확인
# ──────────────────────────────────────────────

@app.get("/api/health")
def health():
    settings = load_settings()
    return {
        "status": "ok",
        "pycapcut_available": PYCAPCUT_AVAILABLE,
        "elevenlabs_configured": bool(settings.get("elevenlabs_api_key")),
    }


# ──────────────────────────────────────────────
# 업로드 파일 정적 서빙 (미리보기용)
# ──────────────────────────────────────────────

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
