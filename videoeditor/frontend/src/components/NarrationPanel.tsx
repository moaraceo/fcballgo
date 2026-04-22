import { useRef, useState } from 'react'
import { Mic, Upload, Trash2, Volume2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useProjectStore } from '../store/useProjectStore'
import { uploadAudio } from '../api/client'

export default function NarrationPanel() {
  const { narration, setNarration, updateNarration } = useProjectStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadAudio(file)
      setNarration({
        file_id: res.file_id,
        filename: res.filename,
        path: res.path,
        start: '0s',
        volume: 1.0,
        fade_in_duration: 0,
        fade_out_duration: 0,
      })
      toast.success(`${file.name} 업로드 완료`)
    } catch {
      toast.error('오디오 업로드 실패')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="track-panel">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-green-400 font-semibold">
          <Mic size={16} />
          <span>나레이션 트랙</span>
        </div>
        <button
          className="btn-icon"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          title="오디오 업로드"
        >
          <Upload size={14} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleUpload}
        />
      </div>

      {!narration ? (
        <div
          className="border-2 border-dashed border-dark-500 rounded-lg p-6 text-center cursor-pointer hover:border-green-400/50 transition-colors"
          onClick={() => fileRef.current?.click()}
        >
          <Mic size={28} className="mx-auto text-gray-600 mb-2" />
          <p className="text-gray-500 text-sm">
            오디오 파일을 클릭하거나 드래그하여 업로드<br />
            <span className="text-xs">(MP3, WAV, M4A, AAC 지원)</span>
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* 파일 정보 */}
          <div className="flex items-center gap-3 p-3 bg-green-400/10 border border-green-400/30 rounded-lg">
            <div className="w-10 h-10 rounded-lg bg-green-400/20 flex items-center justify-center">
              <Volume2 size={18} className="text-green-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{narration.filename}</p>
              <p className="text-xs text-gray-400">시작: {narration.start}</p>
            </div>
            <button
              className="text-gray-500 hover:text-red-400"
              onClick={() => setNarration(null)}
            >
              <Trash2 size={14} />
            </button>
          </div>

          {/* 설정 */}
          <div className="grid grid-cols-2 gap-2">
            <label className="field-label">
              시작 시간
              <input
                className="input-field"
                value={narration.start}
                onChange={(e) => updateNarration({ start: e.target.value })}
                placeholder="0s"
              />
            </label>
            <label className="field-label">
              볼륨 (0~1)
              <input
                className="input-field"
                type="number"
                step="0.1"
                min="0"
                max="1"
                value={narration.volume}
                onChange={(e) => updateNarration({ volume: Number(e.target.value) })}
              />
            </label>
            <label className="field-label">
              페이드인 (초)
              <input
                className="input-field"
                type="number"
                step="0.5"
                min="0"
                value={narration.fade_in_duration}
                onChange={(e) => updateNarration({ fade_in_duration: Number(e.target.value) })}
              />
            </label>
            <label className="field-label">
              페이드아웃 (초)
              <input
                className="input-field"
                type="number"
                step="0.5"
                min="0"
                value={narration.fade_out_duration}
                onChange={(e) => updateNarration({ fade_out_duration: Number(e.target.value) })}
              />
            </label>
          </div>

          {/* 볼륨 슬라이더 */}
          <label className="field-label">
            볼륨 조절
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={narration.volume}
              onChange={(e) => updateNarration({ volume: Number(e.target.value) })}
              className="w-full accent-green-400"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-0.5">
              <span>0</span>
              <span className="text-green-400 font-medium">{Math.round(narration.volume * 100)}%</span>
              <span>100%</span>
            </div>
          </label>
        </div>
      )}
    </div>
  )
}
