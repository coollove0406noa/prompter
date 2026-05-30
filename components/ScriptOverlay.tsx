'use client'
interface ScriptOverlayProps {
  script: string
  containerRef: React.RefObject<HTMLDivElement>
  fontSize: number
  visible: boolean
}
export default function ScriptOverlay({
  script,
  containerRef,
  fontSize,
  visible,
}: ScriptOverlayProps) {
  if (!visible) return null
  return (
    <div
      className="script-overlay"
    >
      <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-black/80 to-transparent pointer-events-none z-10" />
      <div
        ref={containerRef}
        className="hide-scrollbar w-full h-full overflow-y-scroll"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div
          className="px-8 pt-7 pb-4 text-center"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: 2.0,
            color: '#ffffff',
            textShadow: '0 2px 8px rgba(0,0,0,1)',
            fontWeight: 'bold',
          }}
        >
          <div
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            {script}
          </div>
        </div>
        <div style={{ height: '100%' }} />
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-10" />
    </div>
  )
}
