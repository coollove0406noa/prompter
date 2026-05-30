'use client'

import { useState } from 'react'

interface ScriptEditorProps {
  initialScript: string
  onSave: (text: string) => void
  onClose: () => void
}

export default function ScriptEditor({
  initialScript,
  onSave,
  onClose,
}: ScriptEditorProps) {
  const [text, setText] = useState(initialScript)

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
      {/* ヘッダー */}
      <div
        className="flex items-center justify-between px-5 py-4 border-b border-white/10"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)' }}
      >
        <button
          onClick={onClose}
          className="text-white/50 text-sm active:opacity-60"
        >
          キャンセル
        </button>
        <span className="text-white text-sm tracking-widest">台本編集</span>
        <button
          onClick={() => onSave(text)}
          className="text-white text-sm font-medium active:opacity-60"
        >
          保存
        </button>
      </div>

      {/* テキストエリア */}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="flex-1 bg-transparent text-white text-base leading-relaxed p-5 resize-none outline-none placeholder:text-white/20"
        placeholder="台本を入力してください..."
        autoFocus
        style={{
          fontSize: '16px', // iOS zoom防止（16px以上必要）
          paddingBottom: 'env(safe-area-inset-bottom, 16px)',
        }}
      />
    </div>
  )
}
