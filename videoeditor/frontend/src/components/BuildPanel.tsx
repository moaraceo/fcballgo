import { useState } from 'react'
import { Zap, CheckCircle, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useProjectStore } from '../store/useProjectStore'
import { buildProject, renderFromProject } from '../api/client'
import { BuildRequest } from '../types'

export default function BuildPanel() {
  const {
    settings,
    images,
    subtitles,
    srtFile,
    narration,
    isBuilding,
    setIsBuilding,
    loadedProject,
  } = useProjectStore()

  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)

  const handleBuild = async () => {
    if (!settings.project_name.trim()) {
      toast.error('프로젝트 이름을 입력해주세요.')
      return
    }
    if (images.length === 0 && subtitles.length === 0 && !srtFile && !narration) {
      toast.error('최소 하나의 트랙(이미지/자막/나레이션)을 추가해주세요.')
      return
    }

    setIsBuilding(true)
    setResult(null)

    const request: BuildRequest = {
      project_name: settings.project_name,
      width: settings.width,
      height: settings.height,
      capcut_drafts_path: settings.capcut_drafts_path,
      images: images.map(({ file_id, path, start, duration, scale, position_x, position_y }) => ({
        file_id,
        path: path,
        file_path: path,
        start,
        duration,
        scale,
        position_x,
        position_y,
      })),
      subtitles: subtitles.map(({ id: _id, ...rest }) => rest),
      srt: srtFile
        ? {
            file_path: srtFile.path,
            font_size: srtFile.font_size,
            color: srtFile.color,
            position_y: srtFile.position_y,
          }
        : undefined,
      narration: narration
        ? {
            file_path: narration.path,
            start: narration.start,
            volume: narration.volume,
            fade_in_duration: narration.fade_in_duration,
            fade_out_duration: narration.fade_out_duration,
          }
        : undefined,
    }

    try {
      const res = await buildProject(request)
      setResult({ ok: true, message: res.message || '드래프트 생성 완료!' })
      toast.success('CapCut 드래프트가 생성되었습니다!')
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || '빌드 실패'
      setResult({ ok: false, message: msg })
      toast.error(msg)
    } finally {
      setIsBuilding(false)
    }
  }

  const handleRender = async () => {
    if (!loadedProject) {
      toast.error('먼저 projects에서 프로젝트를 불러와주세요.')
      return
    }

    setIsBuilding(true)
    setResult(null)
    try {
      const res = await renderFromProject({
        topic_slug: loadedProject.topic_slug,
        width: settings.width,
        height: settings.height,
        fps: 30,
        audio_path: narration?.path,
      })
      setResult({ ok: true, message: `렌더 완료\n${res.final_mp4}` })
      toast.success('final.mp4 렌더 완료')
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || '렌더 실패'
      setResult({ ok: false, message: msg })
      toast.error(msg)
    } finally {
      setIsBuilding(false)
    }
  }

  const totalSegments = images.length + subtitles.length + (srtFile ? 1 : 0) + (narration ? 1 : 0)
  const canRenderProject = Boolean(loadedProject)

  return (
    <div className="bg-dark-800 border-t border-dark-500 p-4">
      <div className="flex items-center justify-between gap-4">
        {/* 요약 */}
        <div className="flex gap-4 text-xs text-gray-400">
          <span className="text-accent">{images.length} 이미지</span>
          <span className="text-yellow-400">{subtitles.length + (srtFile ? 1 : 0)} 자막</span>
          <span className="text-green-400">{narration ? '1 나레이션' : '나레이션 없음'}</span>
          {loadedProject && (
            <span className="text-cyan-300">프로젝트: {loadedProject.topic_slug}</span>
          )}
        </div>

        {/* 빌드 버튼 */}
        <div className="flex gap-2">
          <button
            onClick={handleRender}
            disabled={isBuilding || !canRenderProject}
            className="btn-primary flex items-center gap-2 px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Zap size={16} className={isBuilding ? 'animate-pulse' : ''} />
            {isBuilding ? '처리 중...' : 'final.mp4 렌더'}
          </button>
          <button
            onClick={handleBuild}
            disabled={isBuilding || totalSegments === 0}
            className="btn-secondary flex items-center gap-2 px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Zap size={16} className={isBuilding ? 'animate-pulse' : ''} />
            {isBuilding ? '처리 중...' : 'CapCut 드래프트 생성'}
          </button>
        </div>
      </div>

      {/* 결과 메시지 */}
      {result && (
        <div
          className={`mt-3 flex items-start gap-2 p-3 rounded-lg text-sm ${
            result.ok
              ? 'bg-green-400/10 border border-green-400/30 text-green-300'
              : 'bg-red-400/10 border border-red-400/30 text-red-300'
          }`}
        >
          {result.ok ? <CheckCircle size={16} className="shrink-0 mt-0.5" /> : <AlertCircle size={16} className="shrink-0 mt-0.5" />}
          <p className="whitespace-pre-wrap">{result.message}</p>
        </div>
      )}
    </div>
  )
}
