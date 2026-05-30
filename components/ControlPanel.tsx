'use client'

import type { ReactNode } from 'react'
import type { RecorderState, SaveStatus } from '@/hooks/useRecorder'

interface ControlPanelProps {
  isScrolling: boolean
  speed: number
  fontSize: number
  recorderState: RecorderState
  saveStatus: SaveStatus
  videoUrl: string | null
  isRecordSupported: boolean
  isRecordingStarting?: boolean
  onToggleScroll: () => void
  onResetScroll: () => void
  onSpeedChange: (v: number) => void
  onFontSizeChange: (v: number) => void
  onStartRecording: () => void
  onSaveVideo: () => void
  onResetRecording: () => void
  onEditScript: () => void
}

function ControlButton({
  label,
  onClick,
  children,
  disabled = false,
  tone = 'default',
}: {
  label: string
  onClick: () => void
  children: ReactNode
  disabled?: boolean
  tone?: 'default' | 'primary' | 'danger'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`control-button control-button-${tone}`}
    >
      <span className="control-button-icon">{children}</span>
      <span className="control-button-label">{label}</span>
    </button>
  )
}

export default function ControlPanel({
  isScrolling,
  speed,
  fontSize,
  recorderState,
  saveStatus,
  videoUrl,
  isRecordSupported,
  isRecordingStarting = false,
  onToggleScroll,
  onResetScroll,
  onSpeedChange,
  onFontSizeChange,
  onStartRecording,
  onSaveVideo,
  onResetRecording,
  onEditScript,
}: ControlPanelProps) {
  const canSave = recorderState === 'stopped' && Boolean(videoUrl)

  return (
    <div className="control-panel pc-side-panel">
      <div className="control-panel-section">
        <div className="control-panel-title">操作</div>

        {canSave ? (
          <>
            <div className="recording-ready">
              <div className="recording-ready-title">保存できます</div>
              <div className="recording-ready-text">
                PCでは「動画を保存」を押すとダウンロードが始まります。
              </div>
            </div>
            <div className="control-button-grid">
              <ControlButton
                label={saveStatus === 'saving' ? '準備中' : '動画を保存'}
                onClick={onSaveVideo}
                disabled={saveStatus === 'saving'}
                tone="primary"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
              </ControlButton>
              <ControlButton label="撮り直す" onClick={onResetRecording}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M20.515 4.356v4.992m0 0h-4.992m4.992 0-3.181-3.183a8.25 8.25 0 0 0-13.803 3.7" />
                </svg>
              </ControlButton>
            </div>
            {saveStatus === 'downloaded' && (
              <p className="control-status">ダウンロードを開始しました。</p>
            )}
            {saveStatus === 'shared' && (
              <p className="control-status">共有シートを開きました。</p>
            )}
            {saveStatus === 'failed' && (
              <p className="control-status control-status-error">保存を開始できませんでした。</p>
            )}
          </>
        ) : (
          <>
            <div className="control-button-grid">
              <ControlButton label="台本" onClick={onEditScript}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" />
                </svg>
              </ControlButton>

              <ControlButton label="先頭へ" onClick={onResetScroll}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3" />
                </svg>
              </ControlButton>

              <ControlButton
                label={isScrolling ? '一時停止' : '台本だけ再生'}
                onClick={onToggleScroll}
                tone="primary"
              >
                {isScrolling ? (
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
                  </svg>
                )}
              </ControlButton>

              <ControlButton
                label={isRecordingStarting ? '3秒待機中' : '録画開始'}
                onClick={onStartRecording}
                disabled={!isRecordSupported || isRecordingStarting}
                tone="danger"
              >
                <span className="record-dot" />
              </ControlButton>
            </div>
            {!isRecordSupported && (
              <p className="control-status control-status-error">このブラウザでは録画を開始できません。</p>
            )}
          </>
        )}
      </div>

      <div className="control-panel-section">
        <div className="slider-row">
          <div className="slider-label">
            <span>速度</span>
            <strong>{speed} px/sec</strong>
          </div>
          <input
            type="range"
            min={5}
            max={120}
            step={1}
            value={speed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="w-full accent-white"
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>文字サイズ</span>
            <strong>{fontSize}</strong>
          </div>
          <input
            type="range"
            min={16}
            max={48}
            step={2}
            value={fontSize}
            onChange={(e) => onFontSizeChange(Number(e.target.value))}
            className="w-full accent-white"
          />
        </div>
      </div>
    </div>
  )
}
