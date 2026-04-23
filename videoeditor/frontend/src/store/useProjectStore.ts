import { create } from 'zustand'
import { ImageItem, SubtitleItem, NarrationItem, SrtFile, ProjectSettings, LoadedProject } from '../types'

interface ProjectStore {
  // 프로젝트 설정
  settings: ProjectSettings
  setSettings: (s: Partial<ProjectSettings>) => void

  loadedProject: LoadedProject | null
  setLoadedProject: (project: LoadedProject | null) => void

  // 이미지 트랙
  images: ImageItem[]
  addImage: (img: ImageItem) => void
  updateImage: (id: string, updates: Partial<ImageItem>) => void
  removeImage: (id: string) => void

  // 자막 트랙
  subtitles: SubtitleItem[]
  addSubtitle: (sub: SubtitleItem) => void
  updateSubtitle: (id: string, updates: Partial<SubtitleItem>) => void
  removeSubtitle: (id: string) => void

  // SRT 파일
  srtFile: SrtFile | null
  setSrtFile: (srt: SrtFile | null) => void

  // 나레이션
  narration: NarrationItem | null
  setNarration: (n: NarrationItem | null) => void
  updateNarration: (updates: Partial<NarrationItem>) => void

  // 빌드 상태
  isBuilding: boolean
  setIsBuilding: (v: boolean) => void
  hydrateFromLoadedProject: (project: LoadedProject) => void
}

export const useProjectStore = create<ProjectStore>((set) => ({
  settings: {
    project_name: '새 프로젝트',
    width: 1920,
    height: 1080,
    capcut_drafts_path: '',
  },
  setSettings: (s) =>
    set((state) => ({ settings: { ...state.settings, ...s } })),

  loadedProject: null,
  setLoadedProject: (project) => set({ loadedProject: project }),

  images: [],
  addImage: (img) => set((state) => ({ images: [...state.images, img] })),
  updateImage: (id, updates) =>
    set((state) => ({
      images: state.images.map((i) => (i.id === id ? { ...i, ...updates } : i)),
    })),
  removeImage: (id) =>
    set((state) => ({ images: state.images.filter((i) => i.id !== id) })),

  subtitles: [],
  addSubtitle: (sub) =>
    set((state) => ({ subtitles: [...state.subtitles, sub] })),
  updateSubtitle: (id, updates) =>
    set((state) => ({
      subtitles: state.subtitles.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    })),
  removeSubtitle: (id) =>
    set((state) => ({ subtitles: state.subtitles.filter((s) => s.id !== id) })),

  srtFile: null,
  setSrtFile: (srt) => set({ srtFile: srt }),

  narration: null,
  setNarration: (n) => set({ narration: n }),
  updateNarration: (updates) =>
    set((state) => ({
      narration: state.narration ? { ...state.narration, ...updates } : null,
    })),

  isBuilding: false,
  setIsBuilding: (v) => set({ isBuilding: v }),

  hydrateFromLoadedProject: (project) =>
    set((state) => {
      const lineCount = Math.max(project.script_lines.length, 1)
      const imagePaths = project.images
      const duration = 2.5

      const images = imagePaths.map((path, index) => ({
        id: crypto.randomUUID(),
        file_id: `project-image-${index + 1}`,
        filename: path.split('/').pop() || `image-${index + 1}`,
        path,
        preview_url: `file://${path}`,
        start: `${(index * duration).toFixed(1)}s`,
        duration: `${duration}s`,
        scale: 1,
        position_x: 0,
        position_y: 0,
      }))

      const subtitles = project.script_lines.map((line, index) => ({
        id: crypto.randomUUID(),
        text: line,
        start: `${(index * duration).toFixed(1)}s`,
        duration: `${duration}s`,
        font_size: 8,
        color: [1, 1, 1, 1] as [number, number, number, number],
        position_y: -0.8,
      }))

      return {
        loadedProject: project,
        settings: {
          ...state.settings,
          project_name: project.topic || project.topic_slug,
          width: 1080,
          height: 1920,
        },
        images,
        subtitles,
        srtFile: null,
      }
    }),
}))
