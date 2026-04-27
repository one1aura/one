import { useState, useRef, useCallback, useEffect } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

type GenType = 'microsoft' | 'spotify' | 'icloud' | 'youtube' | 'discord'

interface GenOptions {
  passwordLength: number
  includeSymbols: boolean
  format: 'email:password' | 'username:password'
  instantMode: boolean
  previewMode: boolean
}

// ─── Generator Configs ────────────────────────────────────────────────────────

const GENS: Array<{
  id: GenType
  label: string
  icon: string
  desc: string
  color: string
  shadow: string
}> = [
  {
    id: 'microsoft',
    label: 'Microsoft',
    icon: '⊞',
    desc: 'Outlook · Hotmail',
    color: '#00d4ff',
    shadow: '0 0 12px #00d4ff, 0 0 24px #00d4ff66',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    icon: '♫',
    desc: 'Music platform',
    color: '#1db954',
    shadow: '0 0 12px #1db954, 0 0 24px #1db95466',
  },
  {
    id: 'icloud',
    label: 'iCloud',
    icon: '☁',
    desc: 'Apple ecosystem',
    color: '#a855f7',
    shadow: '0 0 12px #a855f7, 0 0 24px #a855f766',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    icon: '▶',
    desc: 'Channel creator',
    color: '#ff4444',
    shadow: '0 0 12px #ff4444, 0 0 24px #ff444466',
  },
  {
    id: 'discord',
    label: 'Discord',
    icon: '◆',
    desc: 'Gaming community',
    color: '#5865f2',
    shadow: '0 0 12px #5865f2, 0 0 24px #5865f266',
  },
]

// ─── Web Worker Source ────────────────────────────────────────────────────────

const WORKER_SRC = /* js */ `
const ADJ = ['cool','dark','fast','neon','epic','vibe','elite','hyper','mega','ultra','super','fire','wild','chill','savage','noble','cyber','turbo','ghost','blade','storm','iron','solar','lunar','pixel','swift','prime','nova','flux','zero','toxic','acid','void','glitch','raw','pure','max','hot','icy','based'];
const NOUN = ['wolf','hawk','knight','blade','king','zone','core','nexus','pulse','wave','edge','storm','shadow','rider','force','code','byte','grid','node','star','vault','surge','spark','craft','mind','tech','net','fox','bear','tiger','eagle','viper','cobra','phoenix','dragon','demon','angel','void','aura','flux'];
const NAMES = ['alex','jake','mike','ryan','zoe','luna','max','leo','sam','ace','kai','rex','jay','ash','eli','ivy','nova','cruz','eden','finn','gray','hope','jade','kris','lena','mace','nell','omar','pace','quinn','reed','sage','tara','uri','vera','will','xena','yael','zara','adam'];
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SYMS = '!@#$%^&*_-+=';

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function genPassword(len, symbols) {
  let pool = LOWER + UPPER + DIGITS;
  if (symbols) pool += SYMS;
  const arr = [];
  for (let i = 0; i < len; i++) arr.push(pool[Math.floor(Math.random() * pool.length)]);
  // guarantee at least uppercase + digit
  arr[rand(0, len - 1)] = UPPER[Math.floor(Math.random() * UPPER.length)];
  arr[rand(0, len - 1)] = DIGITS[Math.floor(Math.random() * DIGITS.length)];
  if (symbols && len > 4) arr[rand(0, len - 1)] = SYMS[Math.floor(Math.random() * SYMS.length)];
  return arr.join('');
}

function genMicrosoft(opts) {
  const domains = ['outlook.com', 'hotmail.com', 'live.com', 'msn.com'];
  const name = pick(NAMES) + rand(1, 9999);
  const pass = genPassword(opts.passwordLength, opts.includeSymbols);
  if (opts.format === 'email:password') return name + '@' + pick(domains) + ':' + pass;
  return name + ':' + pass;
}

function genSpotify(opts) {
  const sep = Math.random() > 0.5 ? '_' : '';
  const uname = pick(ADJ) + sep + pick(NOUN) + rand(1, 999);
  const pass = genPassword(opts.passwordLength, opts.includeSymbols);
  if (opts.format === 'email:password') return uname + '@gmail.com:' + pass;
  return uname + ':' + pass;
}

function genICloud(opts) {
  const name = pick(NAMES) + (Math.random() > 0.4 ? rand(1, 999) : '');
  const pass = genPassword(opts.passwordLength, opts.includeSymbols);
  if (opts.format === 'email:password') return name + '@icloud.com:' + pass;
  return name + ':' + pass;
}

function genYouTube(opts) {
  const uname = cap(pick(ADJ)) + cap(pick(NOUN)) + pick(['YT', 'Live', 'TV', 'Official', 'Gaming', 'HD']);
  const pass = genPassword(opts.passwordLength, opts.includeSymbols);
  if (opts.format === 'email:password') return uname.toLowerCase() + rand(1, 99) + '@gmail.com:' + pass;
  return uname + ':' + pass;
}

function genDiscord(opts) {
  const uname = pick(ADJ) + '_' + pick(NOUN) + rand(10, 99);
  const pass = genPassword(opts.passwordLength, opts.includeSymbols);
  if (opts.format === 'username:password') return uname + '#' + rand(1000, 9999) + ':' + pass;
  return uname + rand(1, 99) + '@gmail.com:' + pass;
}

const GENS = { microsoft: genMicrosoft, spotify: genSpotify, icloud: genICloud, youtube: genYouTube, discord: genDiscord };
const CHUNK = 500;

self.onmessage = function(e) {
  const { type, count, options } = e.data;
  const gen = GENS[type];
  if (!gen) { self.postMessage({ type: 'error', message: 'Unknown generator' }); return; }

  const start = Date.now();

  if (options.instantMode) {
    const results = [];
    for (let i = 0; i < count; i++) results.push(gen(options));
    const elapsed = (Date.now() - start) / 1000 || 0.001;
    self.postMessage({ type: 'chunk', chunk: results, percent: 100, speed: Math.round(count / elapsed), done: true });
    return;
  }

  let generated = 0;
  function next() {
    const chunk = [];
    const end = Math.min(generated + CHUNK, count);
    for (let i = generated; i < end; i++) chunk.push(gen(options));
    generated = end;
    const elapsed = (Date.now() - start) / 1000 || 0.001;
    const done = generated >= count;
    self.postMessage({ type: 'chunk', chunk, percent: Math.round((generated / count) * 100), speed: Math.round(generated / elapsed), done });
    if (!done) setTimeout(next, 0);
  }
  next();
};
`

// ─── Virtual List ─────────────────────────────────────────────────────────────

const ROW_H = 22

function VirtualList({
  itemsRef,
  version,
  limit,
  activeColor,
}: {
  itemsRef: React.RefObject<string[]>
  version: number
  limit: number | null
  activeColor: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const items = itemsRef.current
  const display = limit !== null ? items.slice(0, limit) : items
  const total = display.length
  const containerH = 400
  const visible = Math.ceil(containerH / ROW_H) + 6
  const startIdx = Math.max(0, Math.floor(scrollTop / ROW_H) - 2)
  const endIdx = Math.min(total - 1, startIdx + visible)
  // version is used to force re-render when items change
  void version

  return (
    <div
      ref={containerRef}
      className="overflow-auto rounded-b"
      style={{ height: containerH, position: 'relative', background: '#050505' }}
      onScroll={(e) => setScrollTop((e.currentTarget as HTMLDivElement).scrollTop)}
    >
      <div style={{ height: total * ROW_H, position: 'relative' }}>
        {display.slice(startIdx, endIdx + 1).map((item, i) => (
          <div
            key={startIdx + i}
            style={{
              position: 'absolute',
              top: (startIdx + i) * ROW_H,
              left: 0,
              right: 0,
              height: ROW_H,
              display: 'flex',
              alignItems: 'center',
              paddingLeft: 12,
              paddingRight: 12,
              fontFamily: 'monospace',
              fontSize: 12,
              color: activeColor,
            }}
          >
            <span
              style={{ color: '#333', marginRight: 10, minWidth: 40, textAlign: 'right', userSelect: 'none' }}
            >
              {startIdx + i + 1}
            </span>
            {item}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Toggle Component ─────────────────────────────────────────────────────────

function Toggle({
  checked,
  onChange,
  color,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  color: string
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      style={{
        width: 40,
        height: 22,
        borderRadius: 11,
        background: checked ? color : '#222',
        border: `1px solid ${checked ? color : '#444'}`,
        position: 'relative',
        cursor: 'pointer',
        transition: 'all 0.2s',
        boxShadow: checked ? `0 0 8px ${color}88` : 'none',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          left: checked ? 20 : 2,
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: '#fff',
          transition: 'left 0.2s',
        }}
      />
    </button>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function GeneratorHub() {
  const [activeGen, setActiveGen] = useState<GenType>('microsoft')
  const [amount, setAmount] = useState(100)
  const [amountInput, setAmountInput] = useState('100')
  const [options, setOptions] = useState<GenOptions>({
    passwordLength: 12,
    includeSymbols: true,
    format: 'email:password',
    instantMode: false,
    previewMode: false,
  })
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [speed, setSpeed] = useState(0)
  const [version, setVersion] = useState(0)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle')
  const [totalGenerated, setTotalGenerated] = useState(0)

  const workerRef = useRef<Worker | null>(null)
  const resultsRef = useRef<string[]>([])

  const activeConfig = GENS.find((g) => g.id === activeGen)!

  const startGeneration = useCallback(() => {
    if (isGenerating) return
    workerRef.current?.terminate()
    resultsRef.current = []
    setVersion(0)
    setProgress(0)
    setSpeed(0)
    setTotalGenerated(0)
    setIsGenerating(true)

    const blob = new Blob([WORKER_SRC], { type: 'application/javascript' })
    const workerUrl = URL.createObjectURL(blob)
    const worker = new Worker(workerUrl)
    workerRef.current = worker

    worker.onmessage = (e) => {
      const { type, chunk, percent, speed: spd, done } = e.data as {
        type: string
        chunk: string[]
        percent: number
        speed: number
        done: boolean
      }
      if (type === 'chunk') {
        for (const item of chunk) resultsRef.current.push(item)
        setVersion((v) => v + 1)
        setProgress(percent)
        setSpeed(spd)
        setTotalGenerated(resultsRef.current.length)
        if (done) {
          setIsGenerating(false)
          worker.terminate()
          URL.revokeObjectURL(workerUrl)
        }
      } else if (type === 'error') {
        setIsGenerating(false)
        worker.terminate()
        URL.revokeObjectURL(workerUrl)
      }
    }

    worker.postMessage({ type: activeGen, count: amount, options })
  }, [isGenerating, activeGen, amount, options])

  const stopGeneration = useCallback(() => {
    workerRef.current?.terminate()
    workerRef.current = null
    setIsGenerating(false)
  }, [])

  const copyAll = useCallback(async () => {
    if (!resultsRef.current.length) return
    try {
      await navigator.clipboard.writeText(resultsRef.current.join('\n'))
      setCopyStatus('copied')
      setTimeout(() => setCopyStatus('idle'), 2000)
    } catch {
      /* ignore */
    }
  }, [])

  const download = useCallback(() => {
    if (!resultsRef.current.length) return
    const text = resultsRef.current.join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeGen}-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }, [activeGen])

  const clear = useCallback(() => {
    workerRef.current?.terminate()
    workerRef.current = null
    resultsRef.current = []
    setVersion((v) => v + 1)
    setProgress(0)
    setSpeed(0)
    setTotalGenerated(0)
    setIsGenerating(false)
  }, [])

  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
    }
  }, [])

  const setOpt = <K extends keyof GenOptions>(key: K, val: GenOptions[K]) =>
    setOptions((o) => ({ ...o, [key]: val }))

  const handleAmountChange = (val: string) => {
    setAmountInput(val)
    const n = parseInt(val, 10)
    if (!isNaN(n) && n >= 1 && n <= 50000) setAmount(n)
  }

  const displayLimit = options.previewMode && totalGenerated > 100 ? 100 : null

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #000000 0%, #0a0010 50%, #000000 100%)',
        color: '#fff',
        fontFamily: "'Courier New', monospace",
        padding: '16px',
      }}
    >
      {/* ── Header ── */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div
          style={{
            fontSize: 'clamp(18px, 4vw, 32px)',
            fontWeight: 900,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            background: 'linear-gradient(90deg, #00ff88, #a855f7, #00d4ff, #00ff88)',
            backgroundSize: '200%',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            animation: 'gradientShift 4s linear infinite',
            textShadow: 'none',
            marginBottom: 6,
          }}
        >
          ⚡ ULTIMATE GENERATOR HUB X ⚡
        </div>
        <div style={{ color: '#555', fontSize: 12, letterSpacing: '0.2em', textTransform: 'uppercase' }}>
          LOCAL · FAST · POWERFUL · NO API CALLS
        </div>
      </div>

      {/* ── Generator Grid ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: 10,
          marginBottom: 20,
          maxWidth: 900,
          margin: '0 auto 20px',
        }}
      >
        {GENS.map((g) => {
          const isActive = activeGen === g.id
          return (
            <button
              key={g.id}
              onClick={() => setActiveGen(g.id)}
              style={{
                background: isActive ? `${g.color}18` : '#0d0d0d',
                border: `1.5px solid ${isActive ? g.color : '#1a1a1a'}`,
                borderRadius: 10,
                padding: '12px 8px',
                cursor: 'pointer',
                color: '#fff',
                textAlign: 'center',
                transition: 'all 0.2s',
                boxShadow: isActive ? g.shadow : 'none',
                transform: isActive ? 'scale(1.04)' : 'scale(1)',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.border = `1.5px solid ${g.color}66`
                  e.currentTarget.style.boxShadow = `0 0 8px ${g.color}44`
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.border = '1.5px solid #1a1a1a'
                  e.currentTarget.style.boxShadow = 'none'
                }
              }}
            >
              <div style={{ fontSize: 24, marginBottom: 4, filter: isActive ? `drop-shadow(0 0 6px ${g.color})` : 'none' }}>
                {g.icon}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: isActive ? g.color : '#ccc', letterSpacing: '0.05em' }}>
                {g.label}
              </div>
              <div style={{ fontSize: 10, color: '#555', marginTop: 2 }}>{g.desc}</div>
            </button>
          )
        })}
      </div>

      {/* ── Controls Panel ── */}
      <div
        style={{
          maxWidth: 900,
          margin: '0 auto 16px',
          background: '#0d0d0d',
          border: `1px solid ${activeConfig.color}33`,
          borderRadius: 12,
          padding: '16px 20px',
          boxShadow: `0 0 20px ${activeConfig.color}11`,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
            alignItems: 'end',
          }}
        >
          {/* Amount */}
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#666', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Amount (1–50,000)
            </label>
            <input
              type="number"
              min={1}
              max={50000}
              value={amountInput}
              onChange={(e) => handleAmountChange(e.target.value)}
              style={{
                width: '100%',
                background: '#111',
                border: `1px solid ${activeConfig.color}44`,
                borderRadius: 6,
                padding: '8px 12px',
                color: activeConfig.color,
                fontSize: 14,
                fontFamily: 'monospace',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Password Length */}
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#666', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Password Length ({options.passwordLength})
            </label>
            <input
              type="range"
              min={8}
              max={24}
              value={options.passwordLength}
              onChange={(e) => setOpt('passwordLength', parseInt(e.target.value))}
              style={{ width: '100%', accentColor: activeConfig.color, cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#444', marginTop: 2 }}>
              <span>8</span><span>24</span>
            </div>
          </div>

          {/* Format */}
          <div>
            <label style={{ display: 'block', fontSize: 11, color: '#666', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Output Format
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['email:password', 'username:password'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setOpt('format', fmt)}
                  style={{
                    flex: 1,
                    padding: '7px 4px',
                    borderRadius: 6,
                    border: `1px solid ${options.format === fmt ? activeConfig.color : '#222'}`,
                    background: options.format === fmt ? `${activeConfig.color}22` : '#111',
                    color: options.format === fmt ? activeConfig.color : '#555',
                    fontSize: 10,
                    cursor: 'pointer',
                    letterSpacing: '0.05em',
                    fontFamily: 'monospace',
                  }}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Toggles Row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px 24px',
            marginTop: 16,
            paddingTop: 16,
            borderTop: '1px solid #1a1a1a',
          }}
        >
          {[
            { key: 'includeSymbols' as const, label: 'Include Symbols' },
            { key: 'instantMode' as const, label: '⚡ Instant Mode' },
            { key: 'previewMode' as const, label: '👁 Preview Mode (100 shown)' },
          ].map(({ key, label }) => (
            <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: '#aaa' }}>
              <Toggle
                checked={options[key] as boolean}
                onChange={(v) => setOpt(key, v)}
                color={activeConfig.color}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* ── Generate + Action Buttons ── */}
      <div
        style={{
          maxWidth: 900,
          margin: '0 auto 16px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <button
          onClick={isGenerating ? stopGeneration : startGeneration}
          style={{
            flex: '1 1 180px',
            padding: '12px 20px',
            borderRadius: 8,
            border: `1.5px solid ${activeConfig.color}`,
            background: isGenerating ? '#1a0a0a' : `${activeConfig.color}22`,
            color: activeConfig.color,
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            boxShadow: `0 0 16px ${activeConfig.color}55`,
            transition: 'all 0.2s',
            fontFamily: 'monospace',
          }}
        >
          {isGenerating ? '⏹ STOP' : `⚡ GENERATE ${amount.toLocaleString()}`}
        </button>

        <button
          onClick={copyAll}
          disabled={!totalGenerated}
          style={{
            flex: '1 1 120px',
            padding: '12px 16px',
            borderRadius: 8,
            border: '1.5px solid #333',
            background: copyStatus === 'copied' ? '#0a1a0a' : '#111',
            color: copyStatus === 'copied' ? '#00ff88' : '#888',
            fontSize: 13,
            cursor: totalGenerated ? 'pointer' : 'not-allowed',
            opacity: totalGenerated ? 1 : 0.4,
            letterSpacing: '0.05em',
            fontFamily: 'monospace',
          }}
        >
          {copyStatus === 'copied' ? '✓ COPIED' : '📋 COPY ALL'}
        </button>

        <button
          onClick={download}
          disabled={!totalGenerated}
          style={{
            flex: '1 1 120px',
            padding: '12px 16px',
            borderRadius: 8,
            border: '1.5px solid #333',
            background: '#111',
            color: '#888',
            fontSize: 13,
            cursor: totalGenerated ? 'pointer' : 'not-allowed',
            opacity: totalGenerated ? 1 : 0.4,
            letterSpacing: '0.05em',
            fontFamily: 'monospace',
          }}
        >
          ⬇ DOWNLOAD .TXT
        </button>

        <button
          onClick={clear}
          style={{
            flex: '1 1 100px',
            padding: '12px 16px',
            borderRadius: 8,
            border: '1.5px solid #333',
            background: '#111',
            color: '#555',
            fontSize: 13,
            cursor: 'pointer',
            letterSpacing: '0.05em',
            fontFamily: 'monospace',
          }}
        >
          ✕ CLEAR
        </button>
      </div>

      {/* ── Progress Bar ── */}
      {(isGenerating || progress > 0) && (
        <div
          style={{
            maxWidth: 900,
            margin: '0 auto 12px',
            background: '#0d0d0d',
            border: `1px solid ${activeConfig.color}22`,
            borderRadius: 8,
            padding: '10px 16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: '#666', fontFamily: 'monospace' }}>
              {totalGenerated.toLocaleString()} generated
            </span>
            <span style={{ fontSize: 12, color: activeConfig.color, fontFamily: 'monospace', fontWeight: 700 }}>
              {progress}%{' '}
              {speed > 0 && (
                <span style={{ color: '#555', fontWeight: 400, fontSize: 11 }}>
                  · {speed.toLocaleString()}/sec
                </span>
              )}
            </span>
          </div>
          <div
            style={{
              height: 6,
              borderRadius: 3,
              background: '#1a1a1a',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${progress}%`,
                background: `linear-gradient(90deg, ${activeConfig.color}, ${activeConfig.color}aa)`,
                boxShadow: `0 0 8px ${activeConfig.color}`,
                borderRadius: 3,
                transition: 'width 0.15s ease',
              }}
            />
          </div>
        </div>
      )}

      {/* ── Output Panel ── */}
      <div
        style={{
          maxWidth: 900,
          margin: '0 auto',
          background: '#080808',
          border: `1px solid ${activeConfig.color}22`,
          borderRadius: 12,
          overflow: 'hidden',
        }}
      >
        {/* Output Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '10px 16px',
            background: '#0d0d0d',
            borderBottom: `1px solid ${activeConfig.color}22`,
          }}
        >
          <span
            style={{
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: '0.15em',
              color: activeConfig.color,
              fontFamily: 'monospace',
            }}
          >
            ◉ OUTPUT — {activeConfig.label.toUpperCase()}
          </span>
          <span style={{ fontSize: 11, color: '#444', fontFamily: 'monospace' }}>
            {options.previewMode && totalGenerated > 100
              ? `showing 100 of ${totalGenerated.toLocaleString()}`
              : `${totalGenerated.toLocaleString()} entries`}
          </span>
        </div>

        {totalGenerated === 0 && !isGenerating ? (
          <div
            style={{
              height: 400,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#222',
              fontFamily: 'monospace',
              fontSize: 14,
              gap: 8,
            }}
          >
            <div style={{ fontSize: 36 }}>{activeConfig.icon}</div>
            <div>Ready to generate {activeConfig.label} data</div>
            <div style={{ fontSize: 11, color: '#1a1a1a' }}>{activeConfig.desc}</div>
          </div>
        ) : (
          <VirtualList
            itemsRef={resultsRef as React.RefObject<string[]>}
            version={version}
            limit={displayLimit}
            activeColor={activeConfig.color}
          />
        )}
      </div>

      {/* ── Footer ── */}
      <div style={{ textAlign: 'center', marginTop: 24, color: '#1e1e1e', fontSize: 10, letterSpacing: '0.2em', fontFamily: 'monospace' }}>
        ULTIMATE GENERATOR HUB X · ALL LOCAL · NO API · NO TRACKING
      </div>

      {/* ── CSS Animations ── */}
      <style>{`
        @keyframes gradientShift {
          0% { background-position: 0% center; }
          100% { background-position: 200% center; }
        }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button {
          -webkit-appearance: none;
        }
        input[type=number] { -moz-appearance: textfield; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #080808; }
        ::-webkit-scrollbar-thumb { background: #1e1e1e; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #333; }
      `}</style>
    </div>
  )
}
