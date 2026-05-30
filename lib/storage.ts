const SCRIPT_KEY = 'prompter_script'

const DEFAULT_SCRIPT = `ここに台本を入力してください。

自動スクロールで流れます。

フォントサイズや速度は下のパネルで調整できます。

撮影中はボタンが非表示になります。

台本を長く書いてもスクロールで読めます。`

export function loadScript(): string {
  if (typeof window === 'undefined') return DEFAULT_SCRIPT
  try {
    return localStorage.getItem(SCRIPT_KEY) ?? DEFAULT_SCRIPT
  } catch {
    return DEFAULT_SCRIPT
  }
}

export function saveScript(text: string): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(SCRIPT_KEY, text)
  } catch {
    // localStorage unavailable
  }
}
