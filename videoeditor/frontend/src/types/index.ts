export interface ImageItem {
  id: string
  file_id: string
  filename: string
  path: string
  preview_url: string
  start: string       // "0s"
  duration: string    // "3s"
  scale: number
  position_x: number
  position_y: number
}

export interface SubtitleItem {
  id: string
  text: string
  start: string
  duration: string
  font_size: number
  color: [number, number, number, number]  // RGBA 0~1
  position_y: number
}

export interface NarrationItem {
  file_id: string
  filename: string
  path: string
  start: string
  volume: number
  fade_in_duration: number
  fade_out_duration: number
}

export interface SrtFile {
  file_id: string
  filename: string
  path: string
  font_size: number
  color: [number, number, number, number]
  position_y: number
}

export interface ProjectSettings {
  project_name: string
  width: number
  height: number
  capcut_drafts_path: string
}

export interface LoadedProject {
  topic_slug: string
  topic: string
  script_json: string
  assets_dir: string
  render_dir: string
  images: string[]
  videos: string[]
  script_lines: string[]
}

export interface BuildRequest {
  project_name: string
  width: number
  height: number
  capcut_drafts_path: string
  images: Omit<ImageItem, 'id' | 'filename' | 'preview_url'>[]
  subtitles: Omit<SubtitleItem, 'id'>[]
  srt?: {
    file_path: string
    font_size: number
    color: [number, number, number, number]
    position_y: number
  }
  narration?: {
    file_path: string
    start: string
    volume: number
    fade_in_duration: number
    fade_out_duration: number
  }
}

export interface RenderFromProjectRequest {
  topic_slug: string
  width: number
  height: number
  fps?: number
  audio_path?: string
}
