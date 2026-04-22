import { useMemo } from 'react'
import { useProjectStore } from '../store/useProjectStore'

function parseSeconds(s: string): number {
  if (!s) return 0
  const n = parseFloat(s.replace('s', ''))
  return isNaN(n) ? 0 : n
}

const TOTAL_SECONDS = 60
const PX_PER_SEC = 14

export default function Timeline() {
  const { images, subtitles, narration } = useProjectStore()

  const maxTime = useMemo(() => {
    let max = 10
    images.forEach((img) => {
      const end = parseSeconds(img.start) + parseSeconds(img.duration)
      if (end > max) max = end
    })
    subtitles.forEach((sub) => {
      const end = parseSeconds(sub.start) + parseSeconds(sub.duration)
      if (end > max) max = end
    })
    if (narration) {
      const end = parseSeconds(narration.start) + 30
      if (end > max) max = end
    }
    return Math.max(max + 5, 30)
  }, [images, subtitles, narration])

  const totalPx = maxTime * PX_PER_SEC
  const ticks = Array.from({ length: Math.ceil(maxTime) + 1 }, (_, i) => i)

  return (
    <div className="bg-dark-800 border-t border-dark-500 p-3">
      <p className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wide">Timeline Preview</p>
      <div className="overflow-x-auto pb-2">
        <div style={{ width: totalPx + 40 }} className="relative">
          {/* 눈금자 */}
          <div className="relative h-5 border-b border-dark-500 mb-1">
            {ticks.map((t) => (
              <div
                key={t}
                style={{ left: t * PX_PER_SEC }}
                className="absolute top-0 flex flex-col items-center"
              >
                <div className="w-px h-2 bg-dark-400" />
                {t % 5 === 0 && (
                  <span className="text-[9px] text-gray-600 mt-0.5 whitespace-nowrap">
                    {t}s
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* 이미지 트랙 */}
          <div className="relative h-7 mb-1">
            <span className="absolute -left-0 top-1 text-[9px] text-gray-600 w-0 overflow-visible">IMG</span>
            {images.map((img) => {
              const left = parseSeconds(img.start) * PX_PER_SEC
              const width = Math.max(parseSeconds(img.duration) * PX_PER_SEC, 8)
              return (
                <div
                  key={img.id}
                  style={{ left, width }}
                  className="absolute top-0 h-7 bg-accent/30 border border-accent/60 rounded text-[9px] text-accent flex items-center px-1 overflow-hidden"
                  title={`${img.filename} | ${img.start} → +${img.duration}`}
                >
                  <span className="truncate">{img.filename}</span>
                </div>
              )
            })}
          </div>

          {/* 자막 트랙 */}
          <div className="relative h-7 mb-1">
            <span className="absolute -left-0 top-1 text-[9px] text-gray-600 w-0 overflow-visible">SUB</span>
            {subtitles.map((sub) => {
              const left = parseSeconds(sub.start) * PX_PER_SEC
              const width = Math.max(parseSeconds(sub.duration) * PX_PER_SEC, 8)
              return (
                <div
                  key={sub.id}
                  style={{ left, width }}
                  className="absolute top-0 h-7 bg-yellow-400/25 border border-yellow-400/50 rounded text-[9px] text-yellow-300 flex items-center px-1 overflow-hidden"
                  title={`"${sub.text}" | ${sub.start} → +${sub.duration}`}
                >
                  <span className="truncate">{sub.text}</span>
                </div>
              )
            })}
          </div>

          {/* 나레이션 트랙 */}
          {narration && (
            <div className="relative h-7">
              <div
                style={{ left: parseSeconds(narration.start) * PX_PER_SEC, width: 80 }}
                className="absolute top-0 h-7 bg-green-400/25 border border-green-400/50 rounded text-[9px] text-green-300 flex items-center px-1 overflow-hidden"
                title={narration.filename}
              >
                <span className="truncate">{narration.filename}</span>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* 범례 */}
      <div className="flex gap-4 mt-2">
        <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
          <div className="w-3 h-2 rounded bg-accent/40 border border-accent/60" />이미지
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
          <div className="w-3 h-2 rounded bg-yellow-400/30 border border-yellow-400/50" />자막
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
          <div className="w-3 h-2 rounded bg-green-400/30 border border-green-400/50" />나레이션
        </div>
      </div>
    </div>
  )
}
