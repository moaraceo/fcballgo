import { useState, useEffect } from 'react'
import { X, Save, Eye, EyeOff, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { useProjectStore } from '../store/useProjectStore'
import { getSettings, saveSettings } from '../api/client'

interface Props {
  onClose: () => void
}

export default function SettingsModal({ onClose }: Props) {
  const { settings, setSettings } = useProjectStore()
  const [draftsPath, setDraftsPath] = useState(settings.capcut_drafts_path)
  const [projectName, setProjectName] = useState(settings.project_name)
  const [width, setWidth] = useState(settings.width)
  const [height, setHeight] = useState(settings.height)
  const [elevenLabsKey, setElevenLabsKey] = useState('')
  const [keyMasked, setKeyMasked] = useState('')
  const [showKey, setShowKey] = useState(false)

  useEffect(() => {
    getSettings().then((s) => {
      if (s.capcut_drafts_path) setDraftsPath(s.capcut_drafts_path)
      if (s.elevenlabs_api_key_masked) setKeyMasked(s.elevenlabs_api_key_masked)
    }).catch(() => {})
  }, [])

  const handleSave = async () => {
    if (!draftsPath.trim()) {
      toast.error('CapCut 드래프트 경로를 입력해주세요.')
      return
    }
    try {
      const payload: { capcut_drafts_path: string; elevenlabs_api_key?: string } = {
        capcut_drafts_path: draftsPath,
      }
      if (elevenLabsKey.trim()) {
        payload.elevenlabs_api_key = elevenLabsKey.trim()
      }
      await saveSettings(payload)
      setSettings({ capcut_drafts_path: draftsPath, project_name: projectName, width, height })
      toast.success('설정이 저장되었습니다.')
      onClose()
    } catch {
      toast.error('설정 저장에 실패했습니다.')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-dark-700 border border-dark-500 rounded-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">프로젝트 설정</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* 프로젝트명 */}
          <div>
            <label className="block text-sm text-gray-400 mb-1">프로젝트 이름</label>
            <input
              className="input-field w-full"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="새 프로젝트"
            />
          </div>

          {/* 해상도 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-400 mb-1">가로 (px)</label>
              <input
                className="input-field w-full"
                type="number"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">세로 (px)</label>
              <input
                className="input-field w-full"
                type="number"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
              />
            </div>
          </div>

          {/* CapCut 경로 */}
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              CapCut 드래프트 폴더 경로
            </label>
            <input
              className="input-field w-full font-mono text-sm"
              value={draftsPath}
              onChange={(e) => setDraftsPath(e.target.value)}
              placeholder="예: /Users/이름/Movies/CapCut/User Data/Projects/com.lveditor.draft"
            />
            <p className="mt-1 text-xs text-gray-500">
              macOS: ~/Movies/CapCut/User Data/Projects/com.lveditor.draft<br />
              Windows: C:\Users\이름\AppData\Local\CapCut\User Data\Projects\com.lveditor.draft
            </p>
          </div>

          {/* ElevenLabs API 키 */}
          <div className="border-t border-dark-500 pt-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} className="text-purple-400" />
              <label className="text-sm text-gray-400">ElevenLabs API 키</label>
              {keyMasked && (
                <span className="text-[10px] bg-purple-400/20 text-purple-300 px-2 py-0.5 rounded-full">
                  설정됨: {keyMasked}
                </span>
              )}
            </div>
            <div className="relative">
              <input
                className="input-field w-full font-mono text-sm pr-10"
                type={showKey ? 'text' : 'password'}
                value={elevenLabsKey}
                onChange={(e) => setElevenLabsKey(e.target.value)}
                placeholder={keyMasked ? '새 키 입력 시 덮어쓰기' : 'sk_...'}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                onClick={() => setShowKey(!showKey)}
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              ElevenLabs 대시보드 → API Keys에서 발급
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary">취소</button>
          <button onClick={handleSave} className="btn-primary flex items-center gap-2">
            <Save size={16} /> 저장
          </button>
        </div>
      </div>
    </div>
  )
}
