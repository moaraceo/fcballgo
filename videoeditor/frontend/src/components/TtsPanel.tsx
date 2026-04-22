import { useState, useEffect, useRef } from 'react'
import { Sparkles, Play, CheckCircle, Loader2, Volume2, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { getVoices, generateTts } from '../api/client'
import { useProjectStore } from '../store/useProjectStore'

interface Voice {
  voice_id: string
  name: string
  category: string
  description: string
  preview_url: string
  labels: Record<string, string>
}

export default function TtsPanel() {
  const { setNarration } = useProjectStore()
  const [text, setText] = useState('')
  const [voices, setVoices] = useState<Voice[]>([])
  const [selectedVoice, setSelectedVoice] = useState('21m00Tcm4TlvDq8ikWAM') // Rachel
  const [model, setModel] = useState('eleven_multilingual_v2')
  const [stability, setStability] = useState(0.5)
  const [similarity, setSimilarity] = useState(0.75)
  const [style, setStyle] = useState(0.0)
  const [loadingVoices, setLoadingVoices] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState<{ filename: string; path: string; preview_url: string } | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [previewPlaying, setPreviewPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // 목소리 목록 불러오기
  useEffect(() => {
    setLoadingVoices(true)
    getVoices()
      .then((data) => setVoices(data.voices || []))
      .catch(() => toast.error('목소리 목록을 불러오지 못했습니다. API 키를 확인하세요.'))
      .finally(() => setLoadingVoices(false))
  }, [])

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast.error('나레이션 텍스트를 입력해주세요.')
      return
    }
    setGenerating(true)
    try {
      const res = await generateTts({
        text,
        voice_id: selectedVoice,
        model_id: model,
        stability,
        similarity_boost: similarity,
        style,
        use_speaker_boost: true,
      })
      setGenerated(res)
      toast.success('음성 생성 완료!')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || '음성 생성 실패')
    } finally {
      setGenerating(false)
    }
  }

  const handleUseAsNarration = () => {
    if (!generated) return
    setNarration({
      file_id: '',
      filename: generated.filename,
      path: generated.path,
      start: '0s',
      volume: 1.0,
      fade_in_duration: 0,
      fade_out_duration: 0,
    })
    toast.success('나레이션 트랙에 적용되었습니다!')
  }

  const handlePreview = () => {
    if (!generated) return
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
      setPreviewPlaying(false)
    }
    const audio = new Audio(generated.preview_url)
    audioRef.current = audio
    audio.onended = () => setPreviewPlaying(false)
    audio.play()
    setPreviewPlaying(true)
  }

  const selectedVoiceName = voices.find((v) => v.voice_id === selectedVoice)?.name || '목소리 선택'

  const MODELS = [
    { id: 'eleven_multilingual_v2', label: 'Multilingual v2 (권장)' },
    { id: 'eleven_turbo_v2_5', label: 'Turbo v2.5 (빠름)' },
    { id: 'eleven_monolingual_v1', label: 'Monolingual v1 (영어)' },
  ]

  return (
    <div className="track-panel border-purple-500/40">
      <div className="flex items-center gap-2 mb-4 text-purple-400 font-semibold">
        <Sparkles size={16} />
        <span>AI 나레이션 생성</span>
        <span className="text-[10px] bg-purple-400/20 text-purple-300 px-2 py-0.5 rounded-full ml-1">
          ElevenLabs
        </span>
      </div>

      {/* 텍스트 입력 */}
      <div className="mb-3">
        <label className="field-label mb-1">
          나레이션 텍스트
          <textarea
            className="input-field resize-none mt-1"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="여기에 나레이션으로 변환할 텍스트를 입력하세요.&#10;한국어, 영어 등 다국어를 지원합니다."
          />
          <span className="text-right text-[10px] text-gray-600 mt-0.5">
            {text.length}자
          </span>
        </label>
      </div>

      {/* 목소리 선택 */}
      <div className="mb-3">
        <label className="field-label mb-1">
          목소리
          {loadingVoices ? (
            <div className="input-field flex items-center gap-2 text-gray-500">
              <Loader2 size={12} className="animate-spin" />
              <span>목소리 목록 불러오는 중...</span>
            </div>
          ) : (
            <select
              className="input-field mt-1"
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
            >
              {voices.length === 0 ? (
                <option value="21m00Tcm4TlvDq8ikWAM">Rachel (기본값)</option>
              ) : (
                voices.map((v) => (
                  <option key={v.voice_id} value={v.voice_id}>
                    {v.name} {v.labels?.language ? `(${v.labels.language})` : ''} — {v.category}
                  </option>
                ))
              )}
            </select>
          )}
        </label>
      </div>

      {/* 모델 선택 */}
      <div className="mb-3">
        <label className="field-label mb-1">
          모델
          <select
            className="input-field mt-1"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </label>
      </div>

      {/* 고급 설정 토글 */}
      <button
        className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 mb-3 transition-colors"
        onClick={() => setShowAdvanced(!showAdvanced)}
      >
        <ChevronDown size={12} className={`transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        고급 설정 (안정성 / 유사도 / 스타일)
      </button>

      {showAdvanced && (
        <div className="space-y-3 mb-4 p-3 bg-dark-600 rounded-lg border border-dark-500">
          {/* 안정성 */}
          <label className="field-label">
            <div className="flex justify-between">
              <span>안정성 (Stability)</span>
              <span className="text-purple-400">{stability.toFixed(2)}</span>
            </div>
            <input
              type="range" min="0" max="1" step="0.05"
              value={stability}
              onChange={(e) => setStability(Number(e.target.value))}
              className="w-full accent-purple-400"
            />
            <div className="flex justify-between text-[10px] text-gray-600">
              <span>가변적 (표현 풍부)</span>
              <span>안정적 (일관됨)</span>
            </div>
          </label>

          {/* 유사도 */}
          <label className="field-label">
            <div className="flex justify-between">
              <span>유사도 (Similarity Boost)</span>
              <span className="text-purple-400">{similarity.toFixed(2)}</span>
            </div>
            <input
              type="range" min="0" max="1" step="0.05"
              value={similarity}
              onChange={(e) => setSimilarity(Number(e.target.value))}
              className="w-full accent-purple-400"
            />
          </label>

          {/* 스타일 */}
          <label className="field-label">
            <div className="flex justify-between">
              <span>스타일 강도 (Style)</span>
              <span className="text-purple-400">{style.toFixed(2)}</span>
            </div>
            <input
              type="range" min="0" max="1" step="0.05"
              value={style}
              onChange={(e) => setStyle(Number(e.target.value))}
              className="w-full accent-purple-400"
            />
            <p className="text-[10px] text-gray-600">높을수록 스타일이 강해지지만 지연 증가</p>
          </label>
        </div>
      )}

      {/* 생성 버튼 */}
      <button
        onClick={handleGenerate}
        disabled={generating || !text.trim()}
        className="w-full py-2.5 rounded-lg font-semibold text-sm transition-all
                   bg-purple-600 hover:bg-purple-500 text-white
                   disabled:opacity-40 disabled:cursor-not-allowed
                   flex items-center justify-center gap-2"
      >
        {generating ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            음성 생성 중...
          </>
        ) : (
          <>
            <Sparkles size={15} />
            음성 생성
          </>
        )}
      </button>

      {/* 생성 결과 */}
      {generated && (
        <div className="mt-3 p-3 bg-purple-400/10 border border-purple-400/30 rounded-lg space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle size={14} className="text-purple-400 shrink-0" />
            <span className="text-sm text-purple-300 truncate">{generated.filename}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePreview}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs
                         bg-dark-600 hover:bg-dark-500 border border-dark-400 rounded-lg
                         text-gray-300 transition-colors"
            >
              {previewPlaying ? (
                <><Volume2 size={12} className="animate-pulse text-purple-400" /> 재생 중...</>
              ) : (
                <><Play size={12} /> 미리 듣기</>
              )}
            </button>
            <button
              onClick={handleUseAsNarration}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs
                         bg-purple-600 hover:bg-purple-500 rounded-lg text-white
                         font-medium transition-colors"
            >
              <CheckCircle size={12} /> 나레이션에 적용
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
