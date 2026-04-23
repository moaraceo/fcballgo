import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { Settings, Film, Wifi, WifiOff, Sparkles } from 'lucide-react'
import { useProjectStore } from './store/useProjectStore'
import { healthCheck } from './api/client'
import ImageTrackPanel from './components/ImageTrackPanel'
import SubtitleTrackPanel from './components/SubtitleTrackPanel'
import NarrationPanel from './components/NarrationPanel'
import TtsPanel from './components/TtsPanel'
import Timeline from './components/Timeline'
import BuildPanel from './components/BuildPanel'
import SettingsModal from './components/SettingsModal'
import ProjectLoaderPanel from './components/ProjectLoaderPanel'

export default function App() {
  const { settings, setSettings } = useProjectStore()
  const [showSettings, setShowSettings] = useState(false)
  const [backendOk, setBackendOk] = useState<boolean | null>(null)
  const [elevenLabsOk, setElevenLabsOk] = useState(false)
  const [activeTab, setActiveTab] = useState<'tracks' | 'tts'>('tracks')

  // 백엔드 상태 확인
  useEffect(() => {
    healthCheck()
      .then((data) => {
        setBackendOk(true)
        setElevenLabsOk(data.elevenlabs_configured)
      })
      .catch(() => setBackendOk(false))
  }, [])

  return (
    <div className="min-h-screen flex flex-col">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#2a2a2a', color: '#fff', border: '1px solid #3a3a3a' },
        }}
      />

      {/* ── 헤더 ── */}
      <header className="bg-dark-800 border-b border-dark-500 px-5 py-3 flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Film size={20} className="text-accent" />
          <span className="font-bold text-white text-lg">CapCut Automator</span>
        </div>

        {/* 프로젝트명 인라인 편집 */}
        <input
          className="bg-transparent border-b border-transparent hover:border-dark-400 focus:border-accent
                     text-gray-300 text-sm px-1 py-0.5 outline-none transition-colors ml-2 w-48"
          value={settings.project_name}
          onChange={(e) => setSettings({ project_name: e.target.value })}
          placeholder="프로젝트 이름"
        />

        <div className="ml-auto flex items-center gap-3">
          {/* 백엔드 상태 */}
          <span className="flex items-center gap-1.5 text-xs">
            {backendOk === null ? (
              <span className="text-gray-500">연결 확인중...</span>
            ) : backendOk ? (
              <>
                <Wifi size={12} className="text-green-400" />
                <span className="text-green-400">서버 연결됨</span>
              </>
            ) : (
              <>
                <WifiOff size={12} className="text-red-400" />
                <span className="text-red-400">서버 오프라인</span>
              </>
            )}
          </span>

          {/* ElevenLabs 상태 */}
          {elevenLabsOk && (
            <span className="flex items-center gap-1 text-xs text-purple-400">
              <Sparkles size={11} /> ElevenLabs
            </span>
          )}

          {/* 해상도 표시 */}
          <span className="text-xs text-gray-500 bg-dark-700 px-2 py-1 rounded">
            {settings.width} × {settings.height}
          </span>

          {/* 설정 버튼 */}
          <button
            className="btn-icon"
            onClick={() => setShowSettings(true)}
            title="프로젝트 설정"
          >
            <Settings size={15} />
          </button>
        </div>
      </header>

      {/* ── 탭 전환 ── */}
      <div className="bg-dark-800 border-b border-dark-500 px-4 flex gap-1 pt-2">
        <button
          onClick={() => setActiveTab('tracks')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
            activeTab === 'tracks'
              ? 'bg-dark-700 text-white border border-b-transparent border-dark-500'
              : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          트랙 편집
        </button>
        <button
          onClick={() => setActiveTab('tts')}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'tts'
              ? 'bg-dark-700 text-purple-300 border border-b-transparent border-dark-500'
              : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          <Sparkles size={13} /> AI 나레이션
        </button>
      </div>

      {/* ── 메인 콘텐츠 ── */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3">
        {/* CapCut 경로 미설정 경고 */}
        {!settings.capcut_drafts_path && (
          <div
            className="flex items-center gap-3 p-3 bg-yellow-400/10 border border-yellow-400/30
                       rounded-xl text-sm text-yellow-300 cursor-pointer hover:bg-yellow-400/15"
            onClick={() => setShowSettings(true)}
          >
            <Settings size={16} />
            <span>CapCut 드래프트 폴더 경로를 설정해주세요. (클릭하여 설정)</span>
          </div>
        )}

        {activeTab === 'tracks' ? (
          <div className="grid grid-cols-1 gap-3">
            <ProjectLoaderPanel />
            <ImageTrackPanel />
            <SubtitleTrackPanel />
            <NarrationPanel />
          </div>
        ) : (
          <div className="space-y-3">
            {!elevenLabsOk && (
              <div
                className="flex items-center gap-3 p-3 bg-purple-400/10 border border-purple-400/30
                           rounded-xl text-sm text-purple-300 cursor-pointer hover:bg-purple-400/15"
                onClick={() => setShowSettings(true)}
              >
                <Sparkles size={16} />
                <span>ElevenLabs API 키를 설정해주세요. (클릭하여 설정)</span>
              </div>
            )}
            <TtsPanel />
          </div>
        )}
      </main>

      {/* ── 타임라인 ── */}
      <Timeline />

      {/* ── 빌드 패널 ── */}
      <BuildPanel />

      {/* ── 설정 모달 ── */}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
    </div>
  )
}
