import { useRef, useState } from 'react'
import { Plus, Trash2, Subtitles, ChevronDown, ChevronUp, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import { useProjectStore } from '../store/useProjectStore'
import { uploadSrt } from '../api/client'
import { SubtitleItem } from '../types'

export default function SubtitleTrackPanel() {
  const { subtitles, addSubtitle, updateSubtitle, removeSubtitle, srtFile, setSrtFile } =
    useProjectStore()
  const srtRef = useRef<HTMLInputElement>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [newText, setNewText] = useState('')
  const [newStart, setNewStart] = useState('0s')
  const [newDuration, setNewDuration] = useState('2s')
  const [showAdd, setShowAdd] = useState(false)

  const handleAddSubtitle = () => {
    if (!newText.trim()) {
      toast.error('자막 텍스트를 입력해주세요.')
      return
    }
    const sub: SubtitleItem = {
      id: crypto.randomUUID(),
      text: newText,
      start: newStart,
      duration: newDuration,
      font_size: 8,
      color: [1, 1, 1, 1],
      position_y: -0.8,
    }
    addSubtitle(sub)
    setNewText('')
    setShowAdd(false)
    toast.success('자막 추가됨')
  }

  const handleSrtUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const res = await uploadSrt(file)
      setSrtFile({
        file_id: res.file_id,
        filename: res.filename,
        path: res.path,
        font_size: 8,
        color: [1, 1, 1, 1],
        position_y: -0.8,
      })
      toast.success(`SRT 파일 업로드: ${file.name}`)
    } catch {
      toast.error('SRT 업로드 실패')
    } finally {
      if (srtRef.current) srtRef.current.value = ''
    }
  }

  return (
    <div className="track-panel">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-yellow-400 font-semibold">
          <Subtitles size={16} />
          <span>자막 트랙</span>
          <span className="badge bg-yellow-400/20 text-yellow-400">{subtitles.length}</span>
        </div>
        <div className="flex gap-1">
          <button
            className="btn-icon"
            title="SRT 파일 업로드"
            onClick={() => srtRef.current?.click()}
          >
            <Upload size={14} />
          </button>
          <button
            className="btn-icon"
            title="자막 추가"
            onClick={() => setShowAdd(!showAdd)}
          >
            <Plus size={16} />
          </button>
        </div>
        <input
          ref={srtRef}
          type="file"
          accept=".srt"
          className="hidden"
          onChange={handleSrtUpload}
        />
      </div>

      {/* SRT 파일 표시 */}
      {srtFile && (
        <div className="mb-3 p-2 bg-yellow-400/10 border border-yellow-400/30 rounded-lg flex items-center justify-between">
          <span className="text-xs text-yellow-300">SRT: {srtFile.filename}</span>
          <button className="text-gray-400 hover:text-red-400" onClick={() => setSrtFile(null)}>
            <Trash2 size={12} />
          </button>
        </div>
      )}

      {/* 자막 추가 입력창 */}
      {showAdd && (
        <div className="mb-3 p-3 bg-dark-600 rounded-lg space-y-2 border border-dark-500">
          <textarea
            className="input-field w-full resize-none"
            rows={2}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="자막 텍스트 입력..."
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="field-label">
              시작 시간
              <input className="input-field" value={newStart} onChange={(e) => setNewStart(e.target.value)} placeholder="0s" />
            </label>
            <label className="field-label">
              재생 길이
              <input className="input-field" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} placeholder="2s" />
            </label>
          </div>
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary text-xs py-1" onClick={() => setShowAdd(false)}>취소</button>
            <button className="btn-primary text-xs py-1" onClick={handleAddSubtitle}>추가</button>
          </div>
        </div>
      )}

      {subtitles.length === 0 && !showAdd && (
        <p className="text-gray-500 text-sm text-center py-4">
          + 버튼으로 자막을 추가하거나 SRT 파일을 업로드하세요
        </p>
      )}

      <div className="space-y-2">
        {subtitles.map((sub) => (
          <div key={sub.id} className="segment-card border-yellow-400/20">
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white line-clamp-2">{sub.text}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {sub.start} ~ +{sub.duration}
                </p>
              </div>
              <button
                className="text-gray-500 hover:text-yellow-400 shrink-0"
                onClick={() => setExpanded(expanded === sub.id ? null : sub.id)}
              >
                {expanded === sub.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              <button
                className="text-gray-500 hover:text-red-400 shrink-0"
                onClick={() => removeSubtitle(sub.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>

            {expanded === sub.id && (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-dark-500 pt-3">
                <label className="field-label col-span-2">
                  텍스트
                  <textarea
                    className="input-field resize-none"
                    rows={2}
                    value={sub.text}
                    onChange={(e) => updateSubtitle(sub.id, { text: e.target.value })}
                  />
                </label>
                <label className="field-label">
                  시작 시간
                  <input className="input-field" value={sub.start}
                    onChange={(e) => updateSubtitle(sub.id, { start: e.target.value })} />
                </label>
                <label className="field-label">
                  재생 길이
                  <input className="input-field" value={sub.duration}
                    onChange={(e) => updateSubtitle(sub.id, { duration: e.target.value })} />
                </label>
                <label className="field-label">
                  폰트 크기
                  <input className="input-field" type="number" value={sub.font_size}
                    onChange={(e) => updateSubtitle(sub.id, { font_size: Number(e.target.value) })} />
                </label>
                <label className="field-label">
                  세로 위치 (-1~1)
                  <input className="input-field" type="number" step="0.1" value={sub.position_y}
                    onChange={(e) => updateSubtitle(sub.id, { position_y: Number(e.target.value) })} />
                </label>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
