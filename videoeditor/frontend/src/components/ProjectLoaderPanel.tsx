import { useState } from 'react'
import { FolderOpen, RefreshCw, Clapperboard } from 'lucide-react'
import toast from 'react-hot-toast'
import { getProject } from '../api/client'
import { useProjectStore } from '../store/useProjectStore'

export default function ProjectLoaderPanel() {
  const { loadedProject, hydrateFromLoadedProject } = useProjectStore()
  const [topicSlug, setTopicSlug] = useState(loadedProject?.topic_slug || '')
  const [loading, setLoading] = useState(false)

  const handleLoad = async () => {
    const slug = topicSlug.trim()
    if (!slug) {
      toast.error('topic_slug를 입력해주세요.')
      return
    }

    setLoading(true)
    try {
      const project = await getProject(slug)
      hydrateFromLoadedProject(project)
      toast.success(`프로젝트 로드 완료: ${slug}`)
    } catch (err: any) {
      const msg = err.response?.data?.detail || err.message || '프로젝트 로드 실패'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="bg-dark-800 border border-dark-500 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-cyan-300 font-semibold">
          <FolderOpen size={16} />
          <span>프로젝트 로더</span>
        </div>
        {loadedProject && (
          <span className="text-xs text-gray-400">
            현재 로드됨: <span className="text-cyan-300">{loadedProject.topic_slug}</span>
          </span>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <input
          className="input-field flex-1"
          value={topicSlug}
          onChange={(e) => setTopicSlug(e.target.value)}
          placeholder="son-heung-min-transfer"
        />
        <button
          onClick={handleLoad}
          disabled={loading}
          className="btn-primary flex items-center justify-center gap-2 px-4 py-2.5 disabled:opacity-50"
        >
          {loading ? <RefreshCw size={15} className="animate-spin" /> : <Clapperboard size={15} />}
          {loading ? '불러오는 중...' : 'projects에서 불러오기'}
        </button>
      </div>

      <div className="mt-3 text-xs text-gray-500 leading-6">
        `projects/{'{topic_slug}'}/script/script.json` 과 `assets/`를 읽습니다.
      </div>

      {loadedProject && (
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
          <div className="bg-dark-700 rounded-lg px-3 py-2 text-gray-300">
            주제: <span className="text-white">{loadedProject.topic || loadedProject.topic_slug}</span>
          </div>
          <div className="bg-dark-700 rounded-lg px-3 py-2 text-gray-300">
            이미지: <span className="text-accent">{loadedProject.images.length}</span>
          </div>
          <div className="bg-dark-700 rounded-lg px-3 py-2 text-gray-300">
            영상: <span className="text-cyan-300">{loadedProject.videos.length}</span>
          </div>
          <div className="bg-dark-700 rounded-lg px-3 py-2 text-gray-300">
            대본 줄수: <span className="text-yellow-300">{loadedProject.script_lines.length}</span>
          </div>
        </div>
          <div className="text-xs text-gray-500 leading-6">
            `final.mp4 렌더`는 backend가 `assets/images` 또는 `assets/videos`를 직접 읽습니다.
          </div>
        </div>
      )}
    </section>
  )
}
