import './App.css'
import '@/assets/tailwind.css'

import { storage } from '#imports'

import { AudioCompressorOptions } from './AudioCompressorOptions'
import { useOptions } from '@/providers/useOptions'
import { type LimeOptions } from '@/utils/options'

type ToggleProps = {
  optionKey: keyof LimeOptions
  label: string
  description?: string
}

function Option({ optionKey, label, description }: ToggleProps) {
  const { options, updateOption } = useOptions()

  if (optionKey === 'compressorDetails') {
    return null
  }

  const isChecked = options[optionKey]

  return (
    <div className="flex items-center gap-4 overflow-hidden">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{label}</p>
        {description && (
          <p className="text-11 break-keep whitespace-pre-line text-zinc-200">{description}</p>
        )}
      </div>
      <label
        aria-label={label}
        className="inline-flex flex-1 cursor-pointer items-center justify-end"
      >
        <input
          type="checkbox"
          aria-label={label}
          className="peer sr-only"
          checked={isChecked}
          onChange={e => {
            void updateOption(optionKey, e.target.checked)
          }}
        />
        <div className="peer peer-checked:after:border-buffer relative h-5 w-9 rounded-full bg-gray-500 peer-checked:bg-lime-400 peer-focus:ring-1 peer-focus:ring-blue-300 peer-focus:outline-none after:absolute after:inset-s-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full" />
      </label>
    </div>
  )
}

function Header() {
  return (
    <div className="my-5 flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
      <img
        src={browser.runtime.getURL('/icons/128.png')}
        alt="Lime extension logo"
        className="h-12 w-12 shrink-0 object-contain"
      />
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-white">Lime</h1>
        <p className="text-xs text-zinc-500">씨미 도우미</p>
        <span className="text-xs text-zinc-500">v{__APP_VERSION__} </span>
      </div>
    </div>
  )
}

function App() {
  const { isLoading, options } = useOptions()

  return (
    <>
      <header className="flex-row px-8">
        <Header />
      </header>
      <main className="w-full flex-row items-center px-8 text-zinc-50">
        <div className="mt-3 grid gap-6 rounded-2xl border border-white/10 px-5 py-4">
          <Option optionKey="rec" label="녹화 (R)" description="녹화 버튼을 추가합니다." />
          <Option
            optionKey="screenshot"
            label="스크린샷 (S)"
            description="스크린샷 버튼을 추가합니다."
          />
          <Option optionKey="pip" label="PIP (P)" description="브라우저 PIP 버튼을 추가합니다." />
          <Option
            optionKey="seek"
            label="탐색 (불안정, ← / →)"
            description="방송의 이전 또는 다음 부분으로 5초씩 이동합니다."
          />
          <Option
            optionKey="useAudioCompressor"
            label="오디오 컴프레서 사용"
            description="오디오 컴프레서 버튼을 추가합니다."
          />
          {options.useAudioCompressor && <AudioCompressorOptions />}
        </div>

        {isLoading && <p className="mt-4 text-xs text-zinc-400">옵션을 불러오는 중...</p>}
      </main>
      <footer className="mx-3 mt-3 px-5 pb-5 text-xs text-zinc-400">
        <div className="mx-auto mb-3 flex items-center justify-center gap-3">
          <button
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 transition-colors hover:cursor-pointer hover:bg-white/10"
            onClick={() => {
              void storage.clear('local')
            }}
          >
            설정 초기화
          </button>
        </div>
        <p>
          Made with ❤️ by
          <a
            href="https://github.com/khk4912"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:underline"
          >
            <span> kosame</span>
          </a>
          <span> | </span>
          <a
            href="https://github.com/khk4912/Lime"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:underline"
          >
            <span>Lime GitHub</span>
          </a>
        </p>
        <p className="text-xs break-keep text-zinc-600">
          Lime은 '씨미'와 관련이 없는 개인 프로젝트입니다.
        </p>
      </footer>
    </>
  )
}
export default App
