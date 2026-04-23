import { useRef, useState } from 'react'
import { Plus, Trash2, Image, ChevronDown, ChevronUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { useProjectStore } from '../store/useProjectStore'
import { uploadImage } from '../api/client'
import { ImageItem } from '../types'

export default function ImageTrackPanel() {
  const { images, addImage, updateImage, removeImage } = useProjectStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadImage(file)
      const newImg: ImageItem = {
        id: crypto.randomUUID(),
        file_id: res.file_id,
        filename: res.filename,
        path: res.path,
        preview_url: `/uploads/${res.file_id}${res.filename.substring(res.filename.lastIndexOf('.'))}`,
        start: '0s',
        duration: '3s',
        scale: 1.0,
        position_x: 0,
        position_y: 0,
      }
      addImage(newImg)
      toast.success(`${file.name} 업로드 완료`)
    } catch {
      toast.error('이미지 업로드 실패')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="track-panel">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-accent font-semibold">
          <Image size={16} />
          <span>이미지 트랙</span>
          <span className="badge">{images.length}</span>
        </div>
        <button
          className="btn-icon"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          title="이미지 추가"
        >
          <Plus size={16} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleUpload}
        />
      </div>

      {images.length === 0 && (
        <p className="text-gray-500 text-sm text-center py-4">
          + 버튼으로 이미지를 추가하세요
        </p>
      )}

      <div className="space-y-2">
        {images.map((img) => (
            <div key={img.id} className="segment-card">
            <div className="flex items-center gap-2">
              {img.preview_url.startsWith('file://') ? (
                <div className="w-12 h-12 rounded bg-dark-500 flex items-center justify-center text-[10px] text-gray-400">
                  IMG
                </div>
              ) : (
                <img
                  src={img.preview_url}
                  alt={img.filename}
                  className="w-12 h-12 object-cover rounded bg-dark-500"
                  onError={(e) => { (e.target as HTMLImageElement).src = '' }}
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{img.filename}</p>
                <p className="text-xs text-gray-400">
                  시작: {img.start} | 길이: {img.duration}
                </p>
              </div>
              <button
                className="text-gray-500 hover:text-accent"
                onClick={() => setExpanded(expanded === img.id ? null : img.id)}
              >
                {expanded === img.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              <button
                className="text-gray-500 hover:text-red-400"
                onClick={() => removeImage(img.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>

            {expanded === img.id && (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-dark-500 pt-3">
                <label className="field-label">
                  시작 시간
                  <input
                    className="input-field"
                    value={img.start}
                    onChange={(e) => updateImage(img.id, { start: e.target.value })}
                    placeholder="0s"
                  />
                </label>
                <label className="field-label">
                  재생 길이
                  <input
                    className="input-field"
                    value={img.duration}
                    onChange={(e) => updateImage(img.id, { duration: e.target.value })}
                    placeholder="3s"
                  />
                </label>
                <label className="field-label">
                  크기 배율
                  <input
                    className="input-field"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="3"
                    value={img.scale}
                    onChange={(e) => updateImage(img.id, { scale: Number(e.target.value) })}
                  />
                </label>
                <label className="field-label">
                  위치 X (-1~1)
                  <input
                    className="input-field"
                    type="number"
                    step="0.1"
                    min="-1"
                    max="1"
                    value={img.position_x}
                    onChange={(e) => updateImage(img.id, { position_x: Number(e.target.value) })}
                  />
                </label>
                <label className="field-label col-span-2">
                  위치 Y (-1~1)
                  <input
                    className="input-field"
                    type="number"
                    step="0.1"
                    min="-1"
                    max="1"
                    value={img.position_y}
                    onChange={(e) => updateImage(img.id, { position_y: Number(e.target.value) })}
                  />
                </label>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
