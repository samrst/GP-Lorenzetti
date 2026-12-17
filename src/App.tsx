import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'

const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  pulse: 'M2 12h5l3-7 4 14 3-7h5', box: 'M21 8v8l-9 5-9-5V8l9-5 9 5ZM3 8l9 5 9-5m-9 5v8',
  flask: 'M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8',
  alert: 'M10.2 4.7 2.8 18A1.9 1.9 0 0 0 4.5 21h15a1.9 1.9 0 0 0 1.7-3L13.8 4.7a2 2 0 0 0-3.6 0ZM12 9v4m0 4h.01',
  chart: 'M3 3v18h18M7 16l4-6 4 3 5-7', file: 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10ZM13 3v7h7M8 14h8m-8 3h5',
  settings: 'M4 7h16M4 12h16M4 17h16M8 4v6m8-1v6m-5-1v6',
  bell: 'M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10m-8 13h4',
  down: 'm6 9 6 6 6-6', right: 'm9 6 6 6-6 6', arrow: 'M4 12h15m-6-6 6 6-6 6', ext: 'M7 17 17 7M7 7h10v10',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-2 5h18M8 3v4m8-4v4',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 12l3 3 5-6',
  critical: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7v6m0 4h.01',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  temp: 'M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0ZM12 10v7',
  drop: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Z',
  gauge: 'M4 18a9 9 0 1 1 16 0ZM12 14l4-5', info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-8h.01',
  plus: 'M12 5v14M5 12h14', search: 'M16 16l5 5m-3-11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  close: 'm6 6 12 12M18 6 6 18', download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  back: 'M20 12H4m6-6-6 6 6 6', menu: 'M4 6h16M4 12h16M4 18h16',
} as const
type Glyph = keyof typeof paths
const Icon = ({ name, size = 19 }: { name: Glyph; size?: number }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
const nav = [
  ['Visão Geral', 'grid'], ['Monitoramento em Tempo Real', 'pulse'], ['Equipamentos', 'box'], ['Ensaios e Testes', 'flask'],
  ['Diagnósticos', 'alert'], ['Controle Estatístico (CEP)', 'chart'], ['Relatórios', 'file'], ['Configurações', 'settings'],
] as const
const subtitles = [
  'Acompanhe os indicadores operacionais e os ensaios da bancada.',
  'Acompanhe as leituras simuladas e a condição operacional de cada unidade.',
  'Consulte o cadastro e o histórico das unidades monitoradas.',
  'Gerencie os registros laboratoriais e acompanhe seus resultados.',
  'Investigue ocorrências sem confundir hipóteses com falhas confirmadas.',
  'Avalie a estabilidade do processo por amostragem e compare lotes.',
  'Consulte e exporte os resultados demonstrativos da bancada.',
  'Ajuste os parâmetros utilizados exclusivamente nesta simulação.',
]
const lots = ['LT-2401', 'LT-2402', 'LT-2403']
const conditions = ['Normal', 'Atenção', 'Crítico'] as const
type Condition = typeof conditions[number]
type Test = { id: string; equipment: string; state: 'Em andamento' | 'Concluído' | 'Interrompido'; start: number; duration: number; setup: string; capture?: Condition }
const refTime = Date.now()
const hours = (n: number) => n * 3600000
const date = (t: number) => new Intl.DateTimeFormat('pt-BR').format(t)
const shortDate = (t: number) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(t).replace('.', '')
const time = (t: number, seconds = false) => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) }).format(t)
const elapsed = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}h ${String(m % 60).padStart(2, '0')}min`
const fmt = (n: number, digits = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits })
const units = Array.from({ length: 24 }, (_, i) => ({
  id: `AQ-${String(i + 1).padStart(3, '0')}`, serial: `VS-${String(28031 + i)}`, lot: lots[i % lots.length],
  volts: i % 3 === 2 ? 127 : 220, created: refTime - hours(24 * (30 + i)),
  condition: ([1, 7, 14].includes(i) ? 'Atenção' : [2, 11].includes(i) ? 'Crítico' : 'Normal') as Condition,
}))
const categories = ['Temperatura elevada', 'Vazão insuficiente', 'Pressão fora dos parâmetros', 'Instabilidade hidráulica', 'Possível restrição na passagem da água', 'Comportamento térmico incompatível com as condições hidráulicas']
const incidents = [
  { id: 'OC-061', unit: 2, category: 0, variable: 'Temperatura', reading: '55,4 °C · 2,5 L/min', offset: 0.75, severity: 'Crítico' },
  { id: 'OC-060', unit: 1, category: 1, variable: 'Vazão', reading: '3,4 L/min · 47,2 °C', offset: 2.25, severity: 'Atenção' },
  { id: 'OC-059', unit: 11, category: 2, variable: 'Pressão', reading: '204 kPa', offset: 5, severity: 'Crítico' },
  { id: 'OC-058', unit: 7, category: 3, variable: 'Pressão', reading: '80–145 kPa', offset: 26, severity: 'Atenção' },
  { id: 'OC-057', unit: 14, category: 4, variable: 'Vazão', reading: '3,5 L/min', offset: 80, severity: 'Atenção' },
  { id: 'OC-056', unit: 2, category: 5, variable: 'Temperatura / vazão', reading: '54,8 °C · 2,6 L/min', offset: 122, severity: 'Crítico' },
  { id: 'OC-055', unit: 7, category: 1, variable: 'Vazão', reading: '3,6 L/min', offset: 236, severity: 'Atenção' },
] as const
const seededTests: Test[] = Array.from({ length: 18 }, (_, i) => ({
  id: `EN-${String(148 - i).padStart(4, '0')}`, equipment: units[i].id, state: i < 4 ? 'Em andamento' : i % 5 === 0 ? 'Interrompido' : 'Concluído',
  start: refTime - hours(i < 4 ? 0.68 + i * 0.27 : (i - 3) * 11), duration: 32 + i * 3,
  setup: i % 2 ? 'Ciclo nominal · 2.900 W na etapa inicial' : 'Estabilidade térmica · 5.500 W',
}))
const vars = [
  { label: 'Temperatura', full: 'Temperatura da água', unit: '°C', icon: 'temp', color: '#C10230', min: 20, max: 60, normal: 39.8 },
  { label: 'Vazão', full: 'Vazão hidráulica', unit: 'L/min', icon: 'drop', color: '#636466', min: 0, max: 8, normal: 5 },
  { label: 'Pressão', full: 'Pressão da água', unit: 'kPa', icon: 'gauge', color: '#353536', min: 0, max: 200, normal: 112 },
] as const
const settingsStart = { tempWarn: 45, tempMax: 53, flowWarn: 3.8, flowMin: 2.8, pressMin: 20, pressMax: 200, pressMargin: 10, frequency: 5, bench: 'Bancada 04', tempSensor: 'TT-04', flowSensor: 'FT-04', pressSensor: 'PT-04', sample: 5 }
type Settings = typeof settingsStart
const series = (v: number, c: Condition, seed = 0, history = false) => {
  const wiggle = [0, 1.2, .2, 2.4, 1.4, 4.2, 2.7, 3.4, 2.4, 5.3, 6.5, 4.8, 5.15, 4.3, 6.3, 5.6, 7.5, 6.3, 7, 6.5, 8.4, 7.1, 7.5, 7]
  const normal = vars[v].normal + seed * [0.15, .03, .6][v]
  const shift = v === 0 ? c === 'Crítico' ? 15.6 : c === 'Atenção' ? 7.4 : 0 : v === 1 ? c === 'Crítico' ? -2.5 : c === 'Atenção' ? -1.6 : 0 : 0
  return wiggle.map((x, i) => {
    const noise = (x - 7) * (history ? [1.4, .26, 4.3][v] : [.31, .065, 1.2][v])
    return +(normal + noise + shift * Math.max(0, (i - 5) / 18)).toFixed(2)
  })
}
const ui = {
  card: 'min-w-0 rounded-xl border border-rule bg-white shadow-[0_1px_2px_#18181a07]',
  field: 'min-h-11 w-full min-w-0 max-w-full rounded-lg border border-[#d1d3d4] bg-white px-3 text-sm text-graphite',
  button: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#d1d3d4] bg-white px-3.5 text-sm font-semibold hover:bg-canvas',
  primary: 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-bold text-white hover:bg-[#a50029]',
  link: 'inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand hover:underline',
}
const tone: Record<string, string> = {
  Normal: 'bg-[#eaf5ee] text-[#176039]', Atenção: 'bg-[#fff3da] text-[#805000]', Crítico: 'bg-[#fcebef] text-[#a50029]',
  'Em andamento': 'bg-[#eaf5ee] text-[#176039]', Concluído: 'bg-[#ededee] text-[#454545]', Interrompido: 'bg-[#fff3da] text-[#805000]',
}
function Badge({ text }: { text: string }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${tone[text] ?? 'bg-canvas text-graphite'}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{text}</span>
}
function Card({ title, sub, action, children }: { title: string; sub?: string; action?: ReactNode; children: ReactNode }) {
  return <section className={ui.card}><div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 px-5 pt-4 pb-3"><div><h2 className="text-lg leading-tight font-bold">{title}</h2>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>{action}</div>{children}</section>
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-semibold">{label}{children}</label>
}
function Select({ label, value, change, options }: { label: string; value: string; change: (v: string) => void; options: string[] }) {
  return <select className={ui.field} aria-label={label} value={value} onChange={e => change(e.target.value)}>{options.map(x => <option key={x}>{x}</option>)}</select>
}
function Table({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><thead className="bg-[#f8f8f9] text-muted"><tr>{headers.map(h => <th key={h} scope="col" className="whitespace-nowrap px-5 py-3 font-semibold">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t border-rule hover:bg-[#fafafa]">{r.map((x, j) => <td key={j} className="whitespace-nowrap px-5 py-2.5">{x}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="p-6 text-sm text-muted">Nenhum registro encontrado para os filtros selecionados.</p>}</div>
}
type Line = { name: string; values: number[]; color: string; dash?: boolean }
function Plot({ lines, bounds, labels, unit, height = 182, limits, points = false, axisLabel, tickLabels }: {
  lines: Line[]; bounds: [number, number]; labels: string[]; unit: string; height?: number; limits?: { value: number; label: string }[]; points?: boolean; axisLabel?: string; tickLabels?: number[]
}) {
  const uid = useId()
  const [focus, setFocus] = useState<number | null>(null)
  const [min, max] = bounds
  const ticks = tickLabels ?? [max, max - (max - min) / 4, (max + min) / 2, min + (max - min) / 4, min]
  const x = (i: number, count: number) => 4 + i * 592 / Math.max(1, count - 1)
  const y = (n: number) => 6 + (max - n) / (max - min) * 148
  const count = lines[0]?.values.length ?? 0
  const shape = (values: number[]) => values.map((n, i) => {
    const cx = x(i, values.length), cy = y(n)
    if (!i) return `M ${cx},${cy}`
    if (points) return `L ${cx},${cy}`
    const prev = x(i - 1, values.length), py = y(values[i - 1])
    return `C ${(prev + cx) / 2},${py} ${(prev + cx) / 2},${cy} ${cx},${cy}`
  }).join(' ')
  return <div className="px-5 pb-4">
    <div className="mb-1.5 text-xs font-semibold text-muted">{axisLabel ?? unit}</div>
    <div className="grid grid-cols-[42px_minmax(0,1fr)] gap-1">
      <div aria-hidden="true" className="relative text-xs text-muted" style={{ height }}>{ticks.map(n => <span key={n} className="absolute right-2 -translate-y-1/2" style={{ top: `${y(n) / 1.6}%` }}>{fmt(n, Math.abs(max - min) < 8 ? 1 : 0)}</span>)}</div>
      <div className="relative min-w-0" onMouseLeave={() => setFocus(null)}>
        <svg role="img" aria-label={`${axisLabel ?? unit}: ${lines.map(s => `${s.name}, de ${fmt(Math.min(...s.values))} a ${fmt(Math.max(...s.values))} ${unit}`).join('; ')}`} viewBox="0 0 600 160" preserveAspectRatio="none" className="block w-full overflow-visible" style={{ height }} onPointerMove={e => { const b = e.currentTarget.getBoundingClientRect(); setFocus(Math.max(0, Math.min(count - 1, Math.round((e.clientX - b.left) / b.width * (count - 1))))) }}>
          <defs><linearGradient id={uid} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor={lines[0]?.color} stopOpacity=".15" /><stop offset="1" stopColor={lines[0]?.color} stopOpacity=".015" /></linearGradient></defs>
          {ticks.map(n => <line key={n} x1="0" x2="600" y1={y(n)} y2={y(n)} stroke="#e4e5e6" strokeDasharray={n === min ? undefined : '4 4'} />)}
          {!points && lines[0] && <path d={`${shape(lines[0].values)} L596,154 L4,154Z`} fill={`url(#${uid})`} />}
          {limits?.map((l, i) => <line key={l.label} x1="0" x2="600" y1={y(l.value)} y2={y(l.value)} stroke={i === 1 ? '#636466' : '#C10230'} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />)}
          {lines.map(s => <g key={s.name}><path d={shape(s.values)} fill="none" stroke={s.color} strokeWidth="2.1" strokeDasharray={s.dash ? '5 4' : undefined} vectorEffect="non-scaling-stroke" />
            {(points ? s.values : [s.values.at(-1)!]).map((n, i) => <circle key={i} cx={x(points ? i : s.values.length - 1, s.values.length)} cy={y(n)} r={points ? 3.7 : 3.4} fill={limits && (n > limits[0].value || n < limits[2].value) ? '#C10230' : s.color} stroke="white" strokeWidth="1.5" />)}</g>)}
          {focus !== null && <line x1={x(focus, count)} x2={x(focus, count)} y1="6" y2="154" stroke="#636466" strokeDasharray="3 4" />}
        </svg>
        {focus !== null && <div role="status" className="pointer-events-none absolute top-1 z-10 max-w-full rounded-lg border border-rule bg-white p-2 text-sm shadow-sm" style={focus < count / 2 ? { right: 0 } : { left: 0 }}>{lines.map(s => <div key={s.name}>{s.name}: <strong>{fmt(s.values[focus] ?? 0)} {unit}</strong></div>)}</div>}
        <div aria-hidden="true" className="mt-1 flex justify-between gap-1 text-xs text-muted">{labels.map((l, i) => <span key={i} className={i > 0 && i < labels.length - 1 && i % 2 ? 'hidden sm:inline' : ''}>{l}</span>)}</div>
      </div>
    </div>
  </div>
}
function Legend({ items }: { items: { name: string; color: string; dash?: boolean }[] }) {
  return <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">{items.map(x => <span key={x.name} className="inline-flex items-center gap-2"><i aria-hidden="true" className="w-4 border-t-2" style={{ borderColor: x.color, borderStyle: x.dash ? 'dashed' : 'solid' }} />{x.name}</span>)}</div>
}
const Notice = createContext('')
function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const notice = useContext(Notice)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} onCancel={e => { e.preventDefault(); close() }} aria-labelledby={id} className="m-auto max-h-[85vh] w-[min(720px,calc(100%-2rem))] overflow-auto rounded-xl border border-rule bg-white p-0 text-graphite shadow-2xl backdrop:bg-black/55">
    <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3"><h2 id={id} className="text-xl font-bold">{title}</h2><button autoFocus className="grid size-11 place-items-center rounded-lg hover:bg-canvas" aria-label="Fechar" onClick={close}><Icon name="close" /></button></div>
    <div className="p-5">{children}</div>
    {notice && <div role="status" className="sticky bottom-0 border-t border-rule bg-graphite px-5 py-3 text-sm font-semibold text-white">{notice}</div>}
  </dialog>
}
function Stat({ label, value, caption, icon, color = 'neutral' }: { label: string; value: ReactNode; caption: string; icon: Glyph; color?: 'neutral' | 'red' | 'green' | 'amber' }) {
  const colors = { neutral: 'bg-[#f0f0f1] text-[#454545]', red: 'bg-[#fcebf0] text-brand', green: 'bg-[#eaf5ee] text-[#176039]', amber: 'bg-[#fff3da] text-[#805000]' }
  return <div className={`${ui.card} p-4`}><div className={`mb-3 grid size-9 place-items-center rounded-lg ${colors[color]}`}><Icon name={icon} size={18} /></div><div className="text-sm leading-tight font-semibold text-muted">{label}</div><div className="mt-1 text-[28px] leading-tight font-bold tracking-tight tabular-nums">{value}</div><div className="mt-1 text-sm leading-tight text-muted">{caption}</div></div>
}
function Empty({ text }: { text: string }) { return <p className="px-5 pb-5 text-sm text-muted">{text}</p> }
const lotOptions = ['Todos os lotes', ...lots]
const periods = ['Últimas 24 horas', 'Últimos 7 dias', 'Últimos 30 dias']
const periodHours = [24, 168, 720]
const timeMarks = (n: number, now: number) => Array.from({ length: 7 }, (_, i) => n === 24 ? time(now - hours(n - i * n / 6)) : shortDate(now - hours(n - i * n / 6)))
const details = (unit: typeof units[number]) => [
  ['Modelo', `Versátil · ${unit.volts} V`], ['Número de série', unit.serial], ['Lote de fabricação', unit.lot], ['Cadastro', date(unit.created)],
  ['Potências de referência', '5.500 W / 2.900 W'], ['Pressão de funcionamento', '20 a 200 kPa'], ['Conexão hidráulica', '1/2 polegada'], ['Grau de proteção', 'IP24'],
]
function DataGrid({ data }: { data: string[][] }) {
  return <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{data.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="mt-0.5 text-sm font-bold">{v}</dd></div>)}</dl>
}

export default function App() {
  const [page, setPage] = useState(0)
  const [mobile, setMobile] = useState(false)
  const [logoError, setLogoError] = useState(false)
  const [lot, setLot] = useState(lotOptions[0])
  const [period, setPeriod] = useState(periods[1])
  const [variable, setVariable] = useState(0)
  const [equipment, setEquipment] = useState(units[0].id)
  const [selectedTest, setSelectedTest] = useState('')
  const [overrides, setOverrides] = useState<Record<string, Condition>>({})
  const [tests, setTests] = useState(seededTests)
  const [statusFilter, setStatusFilter] = useState('Todos os status')
  const [testFilter, setTestFilter] = useState('Todos os ensaios')
  const [category, setCategory] = useState('Todas as categorias')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<{ type: 'unit' | 'test' | 'incident' | 'new' | 'profile' | 'notifications'; id?: string } | null>(null)
  const [notes, setNotes] = useState<Record<string, { text: string; confirmed: boolean }>>({})
  const [settings, setSettings] = useState(settingsStart)
  const [now, setNow] = useState(refTime)
  const [cepLot, setCepLot] = useState(lots[0])
  const [compare, setCompare] = useState('Sem comparação')
  const [reportType, setReportType] = useState('Por equipamento')
  const [reportTarget, setReportTarget] = useState(units[0].id)
  const [industrial, setIndustrial] = useState(false)
  const [toast, setToast] = useState('')
  const [seen, setSeen] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), settings.frequency * 1000); return () => window.clearInterval(timer) }, [settings.frequency])
  useEffect(() => { if (!toast) return; const id = window.setTimeout(() => setToast(''), 4300); return () => window.clearTimeout(id) }, [toast])
  const move = (n: number) => { setPage(n); setMobile(false); setModal(null); window.scrollTo(0, 0); requestAnimationFrame(() => heading.current?.focus({ preventScroll: true })) }
  const monitor = (id: string, test = '') => { setEquipment(id); setSelectedTest(test); move(1) }
  const currentUnit = units.find(u => u.id === equipment) ?? units[0]
  const maxAge = periodHours[periods.indexOf(period)]
  const inLot = (id: string) => lot === lotOptions[0] || units.find(u => u.id === id)?.lot === lot
  const filteredUnits = units.filter(u => inLot(u.id))
  const filteredTests = tests.filter(t => inLot(t.equipment) && now - t.start <= hours(maxAge))
  const active = filteredTests.filter(t => t.state === 'Em andamento')
  const filteredIncidents = incidents.filter(o => inLot(units[o.unit].id) && now - (refTime - hours(o.offset)) <= hours(maxAge))
  const currentTest = tests.find(t => t.id === selectedTest && t.equipment === equipment && t.state === 'Em andamento') ?? tests.find(t => t.equipment === equipment && t.state === 'Em andamento')
  const dataFor = (u: typeof units[number], v: number, historical = false, captured = false) => series(v, (captured ? undefined : overrides[u.id]) ?? u.condition, historical ? (u.lot === 'LT-2401' ? 1 : u.lot === 'LT-2402' ? 3 : 6) : u.id === 'AQ-001' ? 0 : Number(u.id.slice(-3)) % 4, historical).map((n, i) => historical || captured ? n : n + Math.sin(Math.floor((now - refTime) / (settings.frequency * 1000)) * .78 + i / 4) * [.08, .025, .65][v])
  const reading = (u: typeof units[number], v: number) => dataFor(u, v).at(-1)!
  const classify = (u: typeof units[number]) => {
    const [t, f, p] = vars.map((_, i) => reading(u, i))
    const critical = [t >= settings.tempMax, f <= settings.flowMin, p < settings.pressMin || p > settings.pressMax]
    const warning = [t >= settings.tempWarn, f <= settings.flowWarn, p <= settings.pressMin + settings.pressMargin || p >= settings.pressMax - settings.pressMargin]
    const severity: Condition = critical.some(Boolean) ? 'Crítico' : warning.some(Boolean) ? 'Atenção' : 'Normal'
    return { severity, affected: vars.filter((_, i) => (severity === 'Crítico' ? critical : warning)[i]).map(x => x.label) }
  }
  const current = classify(currentUnit)
  const metric = vars[variable]
  const incidentRows = (list: readonly (typeof incidents[number])[]) => list.map(o => {
    const u = units[o.unit]
    return [<button className={ui.link} onClick={() => setModal({ type: 'incident', id: o.id })}>{u.id}</button>, u.lot, o.variable,
      <span className="text-muted">{shortDate(refTime - hours(o.offset))} · {time(refTime - hours(o.offset))}</span>, <Badge text={o.severity} />,
      <button className="grid size-11 place-items-center rounded-lg text-muted hover:bg-canvas" aria-label={`Ver ocorrência ${o.id}`} onClick={() => setModal({ type: 'incident', id: o.id })}><Icon name="right" size={16} /></button>]
  })
  const testRows = (list: Test[]) => list.map(t => [
    <button className={ui.link} onClick={() => setModal({ type: 'test', id: t.id })}>{t.id}</button>, t.equipment, <Badge text={t.state} />,
    `${shortDate(t.start)} · ${time(t.start)}`, elapsed(t.state === 'Em andamento' ? Math.floor((now - t.start) / 60000) : t.duration), t.setup, t.state === 'Concluído' ? 'Medições registradas' : t.state === 'Interrompido' ? 'Registro parcial' : 'Em coleta',
  ])
  const testHeaders = ['Ensaio', 'Equipamento', 'Status', 'Início', 'Duração', 'Condições', 'Resultado']
  const switchVar = <div className="flex flex-wrap gap-1 rounded-lg bg-canvas p-1" role="group" aria-label="Variável do gráfico">{vars.map((v, i) => <button key={v.label} aria-pressed={i === variable} onClick={() => setVariable(i)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold ${i === variable ? 'bg-white text-brand shadow-sm' : 'text-muted hover:text-graphite'}`}><Icon name={v.icon} size={15} />{v.label}</button>)}</div>
  const filters = <div className="flex flex-wrap gap-2"><div className="min-w-36"><Select label="Filtrar por lote" options={lotOptions} value={lot} change={setLot} /></div><div className="relative min-w-44"><span className="pointer-events-none absolute top-3 left-3 text-muted"><Icon name="calendar" size={17} /></span><select aria-label="Filtrar por período" className={`${ui.field} pl-9`} value={period} onChange={e => setPeriod(e.target.value)}>{periods.map(p => <option key={p}>{p}</option>)}</select></div></div>
  const testData = (t: Test, v: number) => {
    const u = units.find(item => item.id === t.equipment)!
    return t.state === 'Em andamento' ? dataFor(u, v) : series(v, t.capture ?? u.condition, u.id === 'AQ-001' ? 0 : Number(u.id.slice(-3)) % 4)
  }
  const plotUnit = (u: typeof units[number], i: number, height = 145, t?: Test) => {
    const v = vars[i]
    return <Plot lines={[{ name: v.label, values: t ? testData(t, i) : dataFor(u, i), color: v.color }]} bounds={[v.min, v.max]} unit={v.unit} labels={t ? ['Início', 'Fim do recorte'] : ['−30 min', '−25 min', '−20 min', '−15 min', '−10 min', '−5 min', 'Atual']} height={height} />
  }
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1)
  const sample = (l: string, v: number) => {
    const base = vars[v].normal + lots.indexOf(l) * [.4, -.15, 3][v]
    const scale = [.55, .14, 2.5][v]
    return Array.from({ length: settings.sample }, (_, i) => +(base + scale * (l === lots[2] && i === settings.sample - 1 ? 5.8 : [.2, -.6, .8, -.3, .35, -.5, .7, .1, -.4, .65][i % 10])).toFixed(2))
  }
  const cepBase = Array.from({ length: 30 }, (_, i) => vars[variable].normal + [.55, .14, 2.5][variable] * ((i * 13 % 17 - 8) / 7))
  const center = mean(cepBase)
  const sigma = Math.sqrt(cepBase.reduce((s, n) => s + (n - center) ** 2, 0) / (cepBase.length - 1))
  const upper = center + 3 * sigma, lower = center - 3 * sigma
  const cepLimits = [{ label: 'LSC', value: upper }, { label: 'LC', value: center }, { label: 'LIC', value: lower }]
  const cepValues = sample(cepLot, variable)
  const cepLines = [{ name: cepLot, color: '#353536', values: cepValues }, ...(compare === 'Sem comparação' || compare === cepLot ? [] : [{ name: compare, color: '#636466', values: sample(compare, variable), dash: true }])]
  const cepCombined = [...cepLines.flatMap(s => s.values), upper, lower]
  const pad = (Math.max(...cepCombined) - Math.min(...cepCombined)) * .17
  const cepBounds: [number, number] = [Math.min(...cepCombined) - pad, Math.max(...cepCombined) + pad]
  const special = cepLines.flatMap(s => s.values.flatMap((n, i) => n > upper || n < lower ? [`${s.name} · unidade ${i + 1} (${fmt(n, 2)} ${metric.unit})`] : []))

  function saveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const next = Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, typeof v === 'number' ? Number(f.get(k)) : String(f.get(k)).trim()])) as Settings
    if (next.tempWarn >= next.tempMax || next.flowMin >= next.flowWarn || next.pressMin + 2 * next.pressMargin >= next.pressMax || !next.bench || !next.tempSensor || !next.flowSensor || !next.pressSensor) { setToast('Revise a ordem dos limites, a margem de pressão e os campos de identificação.'); return }
    setSettings(next); setToast('Configurações aplicadas a esta sessão.')
  }
  function createTest(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const id = String(f.get('id')).trim().toUpperCase(), setup = String(f.get('setup')).trim()
    if (!id || !setup || tests.some(t => t.id === id)) { setToast('Informe uma identificação inédita e as condições iniciais.'); return }
    const selected = String(f.get('unit'))
    const stamp = Date.now()
    setNow(stamp); setTests([{ id, start: stamp, duration: 0, equipment: selected, setup, state: 'Em andamento' }, ...tests])
    setLot(lotOptions[0]); setTestFilter('Todos os ensaios'); setModal({ type: 'test', id }); setToast('Ensaio registrado nesta sessão.')
  }
  const unitReport = units.find(u => u.id === reportTarget) ?? units[0]
  const testReport = tests.find(t => t.id === reportTarget) ?? tests[0]
  const matchedTests = filteredTests.filter(t => reportType === 'Por equipamento' ? t.equipment === unitReport.id : reportType === 'Por ensaio' ? t.id === testReport.id : reportType === 'Por lote' ? units.find(u => u.id === t.equipment)?.lot === reportTarget : true)
  const reportIncidents = filteredIncidents.filter(o => reportType === 'Por equipamento' ? units[o.unit].id === unitReport.id : reportType === 'Por ensaio' ? units[o.unit].id === testReport.equipment && refTime - hours(o.offset) >= testReport.start && (testReport.state === 'Em andamento' || refTime - hours(o.offset) <= testReport.start + testReport.duration * 60000) : reportType === 'Por lote' ? units[o.unit].lot === reportTarget : true)
  const reportRows: string[][] = reportType === 'Resultados do CEP' ? sample(cepLot, variable).map((x, i) => [`Unidade ${i + 1}`, cepLot, `${fmt(x, 2)} ${metric.unit}`, x > upper || x < lower ? 'Fora do controle estatístico' : 'Dentro do controle estatístico']) :
    reportType === 'Comparativo entre períodos' ? [0, 1].map(i => { const ts = tests.filter(t => inLot(t.equipment) && now - t.start > hours(i * maxAge) && now - t.start <= hours((i + 1) * maxAge)); const os = incidents.filter(o => inLot(units[o.unit].id) && now - (refTime - hours(o.offset)) > hours(i * maxAge) && now - (refTime - hours(o.offset)) <= hours((i + 1) * maxAge)); return [i ? 'Período anterior' : 'Período atual', lot, `${ts.length} ensaios`, `${os.length} ocorrências`] }) :
    reportType === 'Histórico de anomalias' ? reportIncidents.map(o => [o.id, units[o.unit].lot, o.reading, o.severity]) :
    matchedTests.map(t => [t.id, units.find(u => u.id === t.equipment)?.lot ?? '', t.equipment, t.state])
  function exportCsv() {
    const lines = [['Registro', 'Lote', 'Resultado', 'Classificação'], ...reportRows].map(r => r.map(s => `"${s.replaceAll('"', '""')}"`).join(';'))
    const url = URL.createObjectURL(new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = 'thermocheck-demonstrativo.csv'; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); setToast('CSV demonstrativo exportado.')
  }
  const reportTypes = ['Por equipamento', 'Por lote', 'Por ensaio', 'Histórico de anomalias', 'Resultados do CEP', 'Comparativo entre períodos']
  const changeReport = (t: string) => { setReportType(t); setReportTarget(t === 'Por equipamento' ? units[0].id : t === 'Por ensaio' ? tests[0].id : lots[0]) }

  return <div className="min-h-screen">
    {mobile && <button className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setMobile(false)} aria-label="Fechar menu" />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[244px] flex-col overflow-y-auto bg-graphite text-white print:hidden ${mobile ? 'flex' : 'hidden lg:flex'}`}>
      <div className="px-5 pt-7 pb-6">
        {logoError ? <span className="text-base font-bold">Lorenzetti</span> : <img src="./lorenzetti.svg" alt="Lorenzetti" className="h-auto w-[146px]" onError={() => setLogoError(true)} />}
        <div className="mt-6 border-t border-[#38383a] pt-5"><div className="flex items-center gap-2.5"><span className="grid size-8 place-items-center rounded-md bg-brand"><Icon name="pulse" size={19} /></span><span className="text-[19px] font-bold tracking-tight">ThermoCheck</span></div><p className="mt-2 text-sm leading-snug text-[#d1d3d4]">Monitoramento industrial</p></div>
      </div>
      <div className="px-5 pb-2 text-xs font-bold tracking-[.14em] text-[#d1d3d4]">NAVEGAÇÃO</div>
      <nav aria-label="Menu principal" className="grid gap-1 px-3">{nav.map(([name, icon], i) => <button key={name} aria-current={page === i ? 'page' : undefined} onClick={() => move(i)} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-left text-sm leading-tight ${page === i ? 'bg-brand font-bold text-white' : 'font-semibold text-[#e4e4e5] hover:bg-[#303032]'}`}><Icon name={icon} size={18} /><span>{i === 1 ? 'Monitoramento em Tempo Real' : name}</span>{page === i && <span className="ml-auto"><Icon name="right" size={15} /></span>}</button>)}</nav>
      <div className="mt-auto px-5 pt-8 pb-5"><div className="border-t border-[#38383a] pt-4"><div className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 rounded-full bg-[#70d397]" /> Ambiente de demonstração</div><p className="mt-1 text-sm text-[#d1d3d4]">Uso interno · v0.1</p></div></div>
    </aside>
    <div className="min-w-0 lg:ml-[244px] print:ml-0">
      <header className="flex min-h-[65px] items-center justify-between gap-2 border-b border-rule bg-white px-3 sm:px-7">
        <div className="flex min-w-0 items-center gap-2 text-sm"><button className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-canvas lg:hidden" aria-label="Abrir menu" aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Icon name="menu" /></button><span className="hidden text-muted sm:inline">ThermoCheck</span><span className="hidden text-muted sm:inline"><Icon name="right" size={14} /></span><span className="font-semibold">{nav[page][0]}</span></div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3"><span className="hidden items-center gap-2 text-sm font-semibold text-muted md:inline-flex"><Icon name="flask" size={17} /> Laboratório de Qualidade</span><span className="hidden h-7 border-l border-rule md:block" /><button className="relative grid size-11 place-items-center rounded-lg hover:bg-canvas" aria-label="Notificações" onClick={() => { setSeen(true); setModal({ type: 'notifications' }) }}><Icon name="bell" />{!seen && <span className="absolute top-2.5 right-2.5 size-2 rounded-full border border-white bg-brand" />}</button><button className="flex min-h-11 items-center gap-2 rounded-lg px-1 text-left hover:bg-canvas" aria-label="Perfil de Mariana Costa" onClick={() => setModal({ type: 'profile' })}><span className="grid size-8 place-items-center rounded-full bg-[#fcebf0] text-xs font-bold text-brand">MC</span><span className="hidden text-sm font-bold xl:inline">Mariana Costa</span><span className="hidden text-muted xl:inline"><Icon name="down" size={15} /></span></button></div>
      </header>
      <main className="mx-auto max-w-[1670px] px-4 py-6 sm:px-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 print:hidden"><div>
          <div className="mb-2.5 flex flex-wrap items-center gap-2.5"><span className="h-2 w-2 rounded-[2px] bg-brand" /><span className="text-xs font-bold tracking-[.14em] text-brand">CONTROLE DE QUALIDADE</span><span className="rounded-full border border-[#d1d3d4] bg-white px-2.5 py-0.5 text-xs font-semibold text-muted">Dados simulados</span></div>
          <h1 ref={heading} tabIndex={-1} className="text-[32px] leading-[1.08] tracking-[-.035em] outline-none sm:text-[38px]">{nav[page][0]}</h1><p className="mt-2 text-sm text-muted">{subtitles[page]}</p>
        </div><div className="flex flex-wrap gap-2">{[0, 2, 3, 4, 6].includes(page) && filters}{page === 0 && <button className={ui.primary} onClick={() => monitor(equipment)}><Icon name="pulse" size={17} /> Abrir monitoramento</button>}{page === 3 && <button className={ui.primary} onClick={() => setModal({ type: 'new' })}><Icon name="plus" size={17} /> Novo ensaio</button>}</div></div>

        {page === 0 && <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <Stat label="Equipamentos" value={filteredUnits.length} caption="Unidades cadastradas" icon="box" />
            <Stat label="Em teste" value={new Set(active.map(t => t.equipment)).size} caption="Unidades em ensaio" icon="pulse" color="red" />
            <Stat label="Normais" value={filteredUnits.filter(u => classify(u).severity === 'Normal').length} caption="Condição estável" icon="check" color="green" />
            <Stat label="Em atenção" value={filteredUnits.filter(u => classify(u).severity === 'Atenção').length} caption="Requer avaliação" icon="alert" color="amber" />
            <Stat label="Críticos" value={filteredUnits.filter(u => classify(u).severity === 'Crítico').length} caption="Prioridade imediata" icon="critical" color="red" />
            <Stat label="Ensaios no período" value={filteredTests.length} caption="Registros de bancada" icon="flask" />
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.95fr)_minmax(0,1fr)]">
            <Card title="Histórico de medições" sub="Comportamento das grandezas monitoradas">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3">{switchVar}<span className="flex items-center gap-1.5 text-sm text-muted"><span className="size-2 rounded-full" style={{ background: metric.color }} /> Média das leituras</span></div>
              <Plot key={`${variable}-${lot}-${period}`} lines={[{ name: 'Média das leituras', color: metric.color, values: Array.from({ length: 24 }, (_, i) => mean(filteredUnits.map(u => dataFor(u, variable, true)[i])) + Math.sin(i * 1.22) * (maxAge === 24 ? .22 : maxAge === 168 ? .85 : 1.7) * [1, .19, 2.7][variable]) }]} bounds={variable === 0 ? [25, 50] : [metric.min, metric.max]} labels={timeMarks(maxAge, now)} unit={metric.unit} height={178} />
            </Card>
            <Card title="Ensaios em andamento" sub={`${active.length} ${active.length === 1 ? 'ensaio ativo' : 'ensaios ativos'} no período`} action={<span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#eaf5ee] px-2.5 py-1 text-xs font-bold text-[#176039]"><span className="size-1.5 rounded-full bg-current" /> Em operação</span>}>
              <div className="divide-y divide-rule px-5">{active.slice(0, 4).map(t => { const u = units.find(item => item.id === t.equipment)!; return <button key={t.id} onClick={() => monitor(t.equipment, t.id)} className="flex min-h-[56px] w-full items-center gap-3 rounded text-left hover:bg-canvas"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-canvas text-muted"><Icon name="flask" size={17} /></span><span className="min-w-0 flex-1"><strong className="block text-sm">{t.id}</strong><span className="block text-sm text-muted">{u.id} · {u.lot}</span></span><Badge text={classify(u).severity} /><span className="hidden text-muted sm:inline xl:hidden 2xl:inline"><Icon name="right" size={16} /></span></button> })}</div>
              {!active.length && <Empty text="Sem ensaios ativos para este recorte." />}
              <div className="mt-1 border-t border-rule px-5"><button className={ui.link} onClick={() => { setTestFilter('Em andamento'); move(3) }}>Ver ensaios em andamento <Icon name="arrow" size={16} /></button></div>
            </Card>
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.95fr)_minmax(0,1fr)]">
            <Card title="Ocorrências recentes" sub="Eventos detectados durante os ensaios" action={<button className={ui.link} onClick={() => { setCategory('Todas as categorias'); move(4) }}>Ver todas <Icon name="arrow" size={15} /></button>}>
              <Table headers={['Equipamento', 'Lote', 'Variável', 'Data e hora', 'Classificação', 'Detalhes']} rows={incidentRows(filteredIncidents.slice(0, 4))} />
            </Card>
            <Card title="Anomalias no período" sub="Quantidade por nível de criticidade">
              <div className="grid gap-4 px-5 pt-1 pb-5">{(['Crítico', 'Atenção'] as const).map((s, i) => { const n = filteredIncidents.filter(o => o.severity === s).length; return <div key={s}><div className="mb-2 flex justify-between text-sm font-semibold"><span>{s}</span><span>{n}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-canvas"><div className={`h-full rounded-full ${i ? 'bg-[#805000]' : 'bg-brand'}`} style={{ width: `${n / Math.max(1, filteredIncidents.length) * 100}%` }} /></div></div> })}<div className="flex items-center justify-between border-t border-rule pt-3 text-sm"><span className="text-muted">Total de ocorrências</span><strong>{filteredIncidents.length}</strong></div></div>
            </Card>
          </div>
          <Card title="Desempenho por equipamento" sub="Última leitura demonstrativa das unidades no recorte" action={switchVar}><div className="px-5 pt-2"><Legend items={[{ name: `${metric.label} (${metric.unit})`, color: metric.color }]} /></div>
            <Plot lines={[{ name: metric.label, values: filteredUnits.slice(0, 8).map(u => reading(u, variable)), color: metric.color }]} bounds={[metric.min, metric.max]} unit={metric.unit} labels={filteredUnits.slice(0, 8).map(u => u.id)} points />
          </Card>
        </div>}

        {page === 1 && <div className="grid gap-5">
          <Card title={`${currentUnit.id} · Versátil ${currentUnit.volts} V`} sub={`${settings.bench} · ${currentTest?.id ?? 'Sem ensaio ativo · leitura de demonstração'}`} action={<div className="flex flex-wrap gap-2"><Select label="Equipamento em monitoramento" value={equipment} change={id => { setEquipment(id); setSelectedTest('') }} options={units.map(u => u.id)} /></div>}>
            <div className="px-5 pt-1 pb-5"><DataGrid data={[[ 'Número de série', currentUnit.serial ], ['Lote', currentUnit.lot], ['Última leitura simulada', time(now, true)], ['Comunicação', 'Conectada (simulação)'], ['Tempo de ensaio', currentTest ? elapsed(Math.max(0, Math.floor((now - currentTest.start) / 60000))) : '—'], ['Condições', currentTest?.setup ?? 'Cenário avulso']]} /></div>
          </Card>
          <Card title="Sinalização operacional" sub="Classificação pelos critérios demonstrativos configurados" action={<Badge text={current.severity} />}>
            <div className="grid gap-4 px-5 pb-5"><div role="group" aria-label="Selecionar cenário demonstrativo" className="grid gap-2 md:grid-cols-3">{conditions.map((c, i) => <button key={c} aria-pressed={(overrides[equipment] ?? currentUnit.condition) === c} className={`${ui.button} justify-start text-left ${((overrides[equipment] ?? currentUnit.condition) === c) ? 'border-brand ring-1 ring-brand' : ''}`} onClick={() => setOverrides(old => ({ ...old, [equipment]: c }))}><Badge text={c} /><span>{['Parâmetros estáveis', 'Vazão em redução', 'Vazão baixa e temperatura alta'][i]}</span></button>)}</div><p role="status" className="text-sm text-muted">{current.affected.length ? <>Variáveis responsáveis: <strong className="text-graphite">{current.affected.join(' e ')}</strong>.</> : 'As três variáveis estão dentro da faixa normal demonstrativa.'}</p></div>
          </Card>
          <div className="grid gap-3 sm:grid-cols-3">{vars.map((v, i) => <Stat key={v.label} label={v.full} value={<>{fmt(reading(currentUnit, i))} <small className="text-base font-semibold text-muted">{v.unit}</small></>} caption={current.affected.includes(v.label) ? `Condição: ${current.severity.toLowerCase()}` : 'Leitura simulada'} icon={v.icon} color={current.affected.includes(v.label) ? current.severity === 'Crítico' ? 'red' : 'amber' : 'green'} />)}</div>
          <div className="grid gap-5 xl:grid-cols-3">{vars.map((v, i) => <Card key={v.label} title={`Histórico · ${v.label.toLowerCase()}`} sub="Tendência demonstrativa de 30 minutos">{plotUnit(currentUnit, i)}</Card>)}</div>
          <Card title="Instrumentação industrial" sub="Canais previstos para a versão completa" action={<button className={ui.button} aria-expanded={industrial} onClick={() => setIndustrial(!industrial)}>{industrial ? 'Recolher' : 'Exibir canais'} <Icon name="down" size={15} /></button>}>
            {industrial && <div className="grid gap-4 px-5 pb-5"><DataGrid data={[[ 'Temperatura de entrada', '24,0 °C' ], ['Temperatura de saída', `${fmt(reading(currentUnit, 0))} °C`], ['Tensão', `${currentUnit.volts} V`], ['Corrente', `${fmt(5500 / currentUnit.volts)} A`], ['Potência estimada', '5.500 W'], ['Resistência estimada', `${fmt(currentUnit.volts ** 2 / 5500, 2)} Ω`]]} /><p className="text-sm text-muted">Valores ilustrativos para o regime de potência máxima; não são leituras de sensores conectados.</p></div>}
          </Card>
        </div>}

        {page === 2 && <Card title="Cadastro de equipamentos" sub="As datas do filtro de período se aplicam aos ensaios e às ocorrências, não ao cadastro.">
          <div className="flex flex-wrap gap-3 px-5 pb-4"><label className="relative min-w-52 flex-1"><span className="pointer-events-none absolute top-3 left-3 text-muted"><Icon name="search" size={17} /></span><input className={`${ui.field} pl-9`} aria-label="Buscar equipamento" placeholder="Buscar identificação, série, modelo ou lote" value={search} onChange={e => setSearch(e.target.value)} /></label><div className="min-w-44"><Select label="Status do equipamento" value={statusFilter} change={setStatusFilter} options={['Todos os status', ...conditions]} /></div></div>
          <Table headers={['Identificação', 'Modelo', 'Nº de série', 'Lote', 'Cadastro', 'Status', 'Ensaios', 'Ocorrências']} rows={filteredUnits.filter(u => `${u.id} ${u.serial} ${u.lot} versátil ${u.volts}`.toLowerCase().includes(search.trim().toLowerCase()) && (statusFilter === 'Todos os status' || classify(u).severity === statusFilter)).map(u => [<button className={ui.link} onClick={() => setModal({ type: 'unit', id: u.id })}>{u.id}</button>, `Versátil ${u.volts} V`, u.serial, u.lot, date(u.created), <Badge text={classify(u).severity} />, filteredTests.filter(t => t.equipment === u.id).length, filteredIncidents.filter(o => units[o.unit].id === u.id).length])} />
        </Card>}

        {page === 3 && <div className="grid gap-5">
          <div className="grid gap-3 sm:grid-cols-3">{(['Em andamento', 'Concluído', 'Interrompido'] as const).map((s, i) => <Stat key={s} label={['Em andamento', 'Concluídos', 'Interrompidos'][i]} value={filteredTests.filter(t => t.state === s).length} caption="Ensaios no período" icon={(['pulse', 'check', 'critical'] as const)[i]} color={(['red', 'green', 'amber'] as const)[i]} />)}</div>
          <Card title="Registros de ensaio" sub="Selecione um ensaio para ver suas medições e ocorrências." action={<Select label="Status do ensaio" value={testFilter} change={setTestFilter} options={['Todos os ensaios', 'Em andamento', 'Concluído', 'Interrompido']} />}>
            <Table headers={testHeaders} rows={testRows(filteredTests.filter(t => testFilter === 'Todos os ensaios' || t.state === testFilter))} />
          </Card>
        </div>}

        {page === 4 && <Card title="Ocorrências detectadas" sub="Abra um registro para revisar valores, hipóteses e observações técnicas." action={<Select label="Categoria da ocorrência" value={category} change={setCategory} options={['Todas as categorias', ...categories]} />}>
          <Table headers={['Ocorrência', 'Equipamento', 'Categoria', 'Data e hora', 'Criticidade', 'Investigação']} rows={filteredIncidents.filter(o => category === 'Todas as categorias' || categories[o.category] === category).map(o => [
            <button className={ui.link} onClick={() => setModal({ type: 'incident', id: o.id })}>{o.id}</button>, units[o.unit].id, <span className="block max-w-68 whitespace-normal">{categories[o.category]}</span>, `${date(refTime - hours(o.offset))} · ${time(refTime - hours(o.offset))}`, <Badge text={o.severity} />, notes[o.id]?.confirmed ? 'Falha confirmada pelo técnico' : 'Anomalia · em investigação',
          ])} />
        </Card>}

        {page === 5 && <div className="grid gap-5">
          <Card title="Amostragem por lote" sub="Unidades demonstrativas selecionadas para análise do processo.">
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2"><Field label="Lote analisado"><Select label="Lote analisado" value={cepLot} change={setCepLot} options={lots} /></Field><Field label="Comparar com"><Select label="Lote de comparação" value={compare} change={setCompare} options={['Sem comparação', ...lots]} /></Field></div>
          </Card>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Stat label="Unidades analisadas" value={settings.sample} caption={cepLot} icon="box" />{vars.map((v, i) => { const s = sample(cepLot, i); return <Stat key={v.label} label={`${v.label} média`} value={<>{fmt(mean(s))} <small className="text-base text-muted">{v.unit}</small></>} caption={`Amplitude: ${fmt(Math.max(...s) - Math.min(...s), 2)} ${v.unit}`} icon={v.icon} /> })}</div>
          <Card title="Carta de controle individual" sub="Limites calculados a partir de 30 leituras simuladas de uma linha de base independente." action={switchVar}>
            <div className="px-5 pb-3"><Legend items={cepLines} /></div>
            <Plot lines={cepLines} bounds={cepBounds} labels={cepValues.map((_, i) => `U${i + 1}`)} unit={metric.unit} height={218} points limits={cepLimits} />
            <div className="flex flex-wrap gap-3 border-t border-rule px-5 py-4 text-sm">{cepLimits.map(l => <span key={l.label} className="rounded-md bg-canvas px-3 py-2"><strong>{l.label}</strong> {fmt(l.value, 2)} {metric.unit}</span>)}</div>
          </Card>
          <Card title="Interpretação estatística" sub="LC = média da linha de base; LSC e LIC = média ± 3 desvios-padrão amostrais.">
            <div className="grid gap-2 px-5 pb-5 text-sm text-muted"><p>{special.length ? `Possíveis causas especiais — pontos fora dos limites: ${special.join('; ')}.` : 'Nenhum ponto ultrapassou os limites estatísticos nos lotes selecionados.'}</p><p>Ocorrências registradas no lote {cepLot}: <strong>{incidents.filter(o => units[o.unit].lot === cepLot).length}</strong>.</p><p className="font-bold text-graphite">Limites de controle estatístico não são limites técnicos de funcionamento do aquecedor.</p></div>
          </Card>
        </div>}

        {page === 6 && <div className="grid gap-5">
          <div className={`${ui.card} no-print flex flex-wrap items-end gap-3 p-4`}>
            <Field label="Tipo de relatório"><Select label="Tipo de relatório" value={reportType} options={reportTypes} change={changeReport} /></Field>
            {reportType === 'Resultados do CEP' ? <><Field label="Lote do relatório CEP"><Select label="Lote do relatório CEP" value={cepLot} options={lots} change={setCepLot} /></Field><Field label="Variável"><Select label="Variável do relatório CEP" value={metric.label} options={vars.map(v => v.label)} change={v => setVariable(vars.findIndex(x => x.label === v))} /></Field></> : reportTypes.slice(0, 3).includes(reportType) && <Field label="Registro"><Select label="Registro do relatório" value={reportTarget} options={reportType === 'Por equipamento' ? units.map(u => u.id) : reportType === 'Por ensaio' ? tests.map(t => t.id) : lots} change={setReportTarget} /></Field>}
            <div className="ml-auto flex flex-wrap gap-2"><button className={ui.button} onClick={() => window.print()}><Icon name="download" size={17} /> Exportar PDF</button><button className={ui.primary} onClick={exportCsv}><Icon name="download" size={17} /> Exportar CSV</button></div>
          </div>
          <Card title={`Relatório técnico · ${reportType}`} sub={`Prévia demonstrativa · ${date(now)} · ${settings.bench}`}>
            <div className="grid gap-4 px-5 pb-4"><DataGrid data={[[ 'Registros no recorte', String(reportRows.length) ], ['Período selecionado', period], ['Filtro de lote', lot], ['Ocorrências no recorte', String(reportIncidents.length)]]} /></div>
            {reportType === 'Resultados do CEP' ? <Plot lines={[cepLines[0]]} bounds={cepBounds} labels={cepValues.map((_, i) => `U${i + 1}`)} unit={metric.unit} limits={cepLimits} points /> :
              ['Por equipamento', 'Por ensaio'].includes(reportType) ? plotUnit(reportType === 'Por ensaio' ? units.find(u => u.id === testReport.equipment)! : unitReport, 0, 145, reportType === 'Por ensaio' ? testReport : undefined) :
              reportType === 'Por lote' ? <Plot lines={[{ name: 'Temperatura', color: '#C10230', values: sample(reportTarget, 0) }]} bounds={[34, 46]} labels={Array.from({ length: settings.sample }, (_, i) => `U${i + 1}`)} unit="°C" points /> :
              <div className="grid gap-2 px-5 pb-5">{(reportType === 'Comparativo entre períodos' ? reportRows.map(r => [r[0], parseInt(r[2])] as const) : conditions.slice(1).map(s => [s, reportIncidents.filter(o => o.severity === s).length] as const)).map(([name, n]) => <div key={name} className="grid grid-cols-[150px_minmax(0,1fr)_30px] items-center gap-2 text-sm"><span>{name}</span><div className="h-2 rounded-full bg-canvas"><div className="h-full rounded-full bg-brand" style={{ width: `${n / Math.max(1, reportType === 'Comparativo entre períodos' ? tests.length : reportIncidents.length) * 100}%` }} /></div><strong>{n}</strong></div>)}</div>}
            <Table headers={['Registro', 'Lote', 'Resultado', 'Classificação']} rows={reportRows} />
            <div className="grid gap-2 border-t border-rule p-5 text-sm"><h3 className="font-bold">Observações técnicas</h3><p className="text-muted">Dados sintéticos para validação da interface. Os resultados não certificam conformidade nem substituem a avaliação técnica.</p>{reportIncidents.filter(o => notes[o.id]?.text).map(o => <p key={o.id}><strong>{o.id}:</strong> {notes[o.id].text}</p>)}</div>
          </Card>
        </div>}

        {page === 7 && <form key={JSON.stringify(settings)} onSubmit={saveSettings} className="grid gap-5">
          <div className="flex gap-3 rounded-lg border border-[#ead5a2] bg-[#fff3da] p-4 text-sm text-[#674100]"><Icon name="info" /><p><strong>Validação técnica obrigatória.</strong> Temperatura, vazão e critérios de sinalização são demonstrativos, não especificações oficiais. A equipe técnica da Lorenzetti deverá definir e validar os limites antes de qualquer uso industrial. A faixa de pressão de referência informada para o Versátil é 20 a 200 kPa.</p></div>
          <Card title="Limites de referência e sinalização" sub="Verde dentro da faixa; amarelo na aproximação; vermelho fora do critério crítico.">
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2 xl:grid-cols-3">{([
              ['tempWarn', 'Temperatura · atenção a partir de (°C)'], ['tempMax', 'Temperatura · crítica a partir de (°C)'],
              ['flowWarn', 'Vazão · atenção até (L/min)'], ['flowMin', 'Vazão · crítica até (L/min)'],
              ['pressMin', 'Pressão · mínimo (kPa)'], ['pressMax', 'Pressão · máximo (kPa)'], ['pressMargin', 'Pressão · margem de atenção (kPa)'],
            ] as const).map(([key, label]) => <Field key={key} label={label}><input className={ui.field} required name={key} type="number" min="0" step=".1" defaultValue={settings[key]} /></Field>)}</div>
          </Card>
          <Card title="Bancada, sensores e amostragem" sub="Identificação de canais e frequência de atualização demonstrativa.">
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2 xl:grid-cols-3">{([
              ['bench', 'Identificação da bancada'], ['tempSensor', 'Sensor de temperatura'], ['flowSensor', 'Sensor de vazão'], ['pressSensor', 'Sensor de pressão'], ['frequency', 'Frequência de leitura (s)'], ['sample', 'Unidades por amostra CEP'],
            ] as const).map(([key, label]) => <Field key={key} label={label}><input className={ui.field} required name={key} type={typeof settings[key] === 'number' ? 'number' : 'text'} min={key === 'sample' ? 2 : 1} max={key === 'sample' ? 10 : 60} defaultValue={settings[key]} /></Field>)}</div>
          </Card>
          <div className="flex flex-wrap items-center justify-end gap-3"><button className={ui.button} type="button" onClick={() => { setSettings({ ...settingsStart }); setToast('Parâmetros demonstrativos restaurados.'); const form = document.querySelector<HTMLFormElement>('main form'); form?.reset() }}>Restaurar padrão</button><button className={ui.primary} type="submit">Aplicar configurações</button></div>
        </form>}
        <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-rule pt-4 pb-2 text-sm text-muted print:hidden"><span>ThermoCheck · Engenharia e Controle de Qualidade</span><span>Protótipo demonstrativo · Dados da sessão</span></footer>
      </main>
    </div>

    {modal && <Notice.Provider value={toast}>{(() => {
      const close = () => setModal(null)
      if (modal.type === 'profile') return <Modal title="Perfil do usuário" close={close}><DataGrid data={[[ 'Nome', 'Mariana Costa' ], ['Área', 'Laboratório de Qualidade'], ['Função', 'Engenharia de testes'], ['Acesso', 'Perfil demonstrativo']]} /></Modal>
      if (modal.type === 'notifications') return <Modal title="Notificações de bancada" close={close}><div className="grid gap-2">{incidents.slice(0, 3).map(o => <button key={o.id} className={`${ui.button} justify-between text-left`} onClick={() => setModal({ type: 'incident', id: o.id })}><span>{units[o.unit].id} · {categories[o.category]}</span><Badge text={o.severity} /></button>)}</div></Modal>
      if (modal.type === 'new') return <Modal title="Iniciar registro de ensaio" close={close}><form onSubmit={createTest} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Equipamento e lote"><select className={ui.field} name="unit" defaultValue={equipment}>{units.map(u => <option key={u.id} value={u.id}>{u.id} · {u.lot}</option>)}</select></Field><Field label="Identificação do ensaio"><input name="id" className={ui.field} required maxLength={24} placeholder="Ex.: EN-0149" /></Field></div>
        <Field label="Condições iniciais"><textarea className={`${ui.field} py-2`} required name="setup" rows={3} placeholder="Regime elétrico, condições hidráulicas e objetivo do ensaio" /></Field>
        <p className="text-sm text-muted">O lote é vinculado ao equipamento escolhido. O registro fica disponível apenas nesta sessão.</p><button className={`${ui.primary} justify-self-end`} type="submit">Iniciar ensaio</button></form></Modal>
      if (modal.type === 'incident') {
        const o = incidents.find(item => item.id === modal.id)!
        const u = units[o.unit]
        const idx = o.category === 2 || o.category === 3 ? 2 : o.category === 1 || o.category === 4 ? 1 : 0
        const historical = idx === 2 ? (o.category === 2 ? [111, 130, 168, 193, 204] : [110, 145, 84, 139, 80]) : dataFor(u, idx, false, true)
        const cause = ['Verificar compatibilidade entre potência aplicada e vazão, e conferir o sensor térmico.', 'Inspecionar entrada, passagem da água e calibração do sensor de vazão.', 'Verificar alimentação hidráulica, regulador de bancada e calibração do transdutor.', 'Inspecionar oscilações na alimentação hidráulica e ar na linha de teste.', 'Verificar obstrução física, filtros e diferença de pressão no circuito.', 'Verificar sincronização das leituras, vazão e potência elétrica aplicada.'][o.category]
        const reference = idx === 2 ? 'Pressão de referência do produto: 20–200 kPa. Critérios da bancada são demonstrativos.' : idx === 1 ? 'Critério da captura (simulado): atenção ≤ 3,8 L/min; crítico ≤ 2,8 L/min.' : 'Critério da captura (simulado): atenção ≥ 45 °C; crítico ≥ 53 °C.'
        return <Modal key={o.id} title={`${o.id} · ${categories[o.category]}`} close={close}><div className="grid gap-4">
          <div className="flex flex-wrap gap-2"><Badge text={o.severity} /><Badge text={notes[o.id]?.confirmed ? 'Falha confirmada pelo técnico' : 'Anomalia detectada · não confirmada'} /></div>
          <DataGrid data={[[ 'Equipamento', u.id ], ['Lote', u.lot], ['Data e hora', `${date(refTime - hours(o.offset))} · ${time(refTime - hours(o.offset))}`], ['Variável', o.variable], ['Valor registrado', o.reading]]} />
          <p className="text-sm text-muted">{reference}</p>
          <Card title="Histórico da alteração" sub="Tendência ilustrativa antes da ocorrência"><Plot lines={[{ name: vars[idx].label, values: idx === 2 ? historical : historical.map((n, i) => { const target = o.category === 0 ? 55.4 : o.category === 1 ? 3.4 : o.category === 4 ? 3.5 : 54.8; return n + (target - historical.at(-1)!) * i / (historical.length - 1) }), color: vars[idx].color }]} bounds={[vars[idx].min, idx === 2 ? 240 : vars[idx].max]} unit={vars[idx].unit} labels={['Início do recorte', 'Ocorrência']} height={110} /></Card>
          <div className="rounded-lg bg-canvas p-3 text-sm"><strong>Hipótese a investigar, não diagnóstico definitivo</strong><p className="mt-1 text-muted">{cause}</p></div>
          <form className="grid gap-3" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); const text = String(f.get('notes')).trim(); if (f.has('confirmed') && !text) { setToast('Registre a evidência técnica antes de confirmar a falha.'); return } setNotes({ ...notes, [o.id]: { text, confirmed: f.has('confirmed') } }); setToast('Investigação atualizada nesta sessão.') }}>
            <Field label="Observações do responsável técnico"><textarea className={`${ui.field} py-2`} rows={3} name="notes" defaultValue={notes[o.id]?.text} placeholder="Registre verificações e evidências observadas." /></Field>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="confirmed" className="size-4 accent-brand" defaultChecked={notes[o.id]?.confirmed} /> Falha confirmada após verificação técnica</label><button className={`${ui.primary} justify-self-end`}>Salvar observações</button>
          </form></div></Modal>
      }
      if (modal.type === 'unit') {
        const u = units.find(item => item.id === modal.id)!
        return <Modal key={u.id} title={`${u.id} · Detalhes do equipamento`} close={close}><div className="grid gap-4"><div className="flex flex-wrap items-center justify-between gap-2"><Badge text={classify(u).severity} /><button className={ui.primary} onClick={() => monitor(u.id)}>Abrir monitoramento <Icon name="ext" size={16} /></button></div><DataGrid data={details(u)} /><Card title="Medições recentes">{plotUnit(u, 0, 105)}</Card><Card title="Histórico de ensaios"><Table headers={testHeaders} rows={testRows(tests.filter(t => t.equipment === u.id))} /></Card><Card title="Ocorrências do equipamento"><Table headers={['Equipamento', 'Lote', 'Variável', 'Data e hora', 'Classificação', 'Detalhes']} rows={incidentRows(incidents.filter(o => units[o.unit].id === u.id))} /></Card></div></Modal>
      }
      const t = tests.find(item => item.id === modal.id)!
      const u = units.find(item => item.id === t.equipment)!
      const tEnd = t.state === 'Em andamento' ? now : t.start + t.duration * 60000
      return <Modal key={t.id} title={`${t.id} · Detalhes do ensaio`} close={close}><div className="grid gap-4"><div className="flex flex-wrap items-center justify-between gap-2"><Badge text={t.state} /><button className={ui.primary} onClick={() => monitor(u.id, t.id)}>Monitorar {u.id} <Icon name="ext" size={16} /></button></div>
        <DataGrid data={[[ 'Equipamento', u.id ], ['Lote', u.lot], ['Início', `${date(t.start)} · ${time(t.start)}`], ['Duração', elapsed(Math.max(0, Math.floor((tEnd - t.start) / 60000)))], ['Condições', t.setup], ['Resultado', t.state === 'Concluído' ? 'Medições registradas' : t.state === 'Interrompido' ? 'Registro parcial' : 'Em coleta']]} />
        {vars.map((v, i) => <Card key={v.label} title={v.full} sub="Histórico ilustrativo da variável">{plotUnit(u, i, 105, t)}</Card>)}
        <Card title="Último registro ilustrativo"><Table headers={['Variável', 'Valor', 'Unidade']} rows={vars.map((v, i) => [v.label, fmt(testData(t, i).at(-1)!), v.unit])} /></Card>
        <Card title="Ocorrências no intervalo do ensaio"><Table headers={['Equipamento', 'Lote', 'Variável', 'Data e hora', 'Classificação', 'Detalhes']} rows={incidentRows(incidents.filter(o => { const stamp = refTime - hours(o.offset); return units[o.unit].id === u.id && stamp >= t.start && stamp <= tEnd }))} /></Card>
        {t.state === 'Em andamento' && <div className="flex flex-wrap justify-end gap-2">{(['Interrompido', 'Concluído'] as const).map(s => <button key={s} className={s === 'Concluído' ? ui.primary : ui.button} onClick={() => { setTests(old => old.map(row => row.id === t.id ? { ...row, state: s, capture: overrides[u.id] ?? u.condition, duration: Math.max(0, Math.floor((Date.now() - row.start) / 60000)) } : row)); setToast('Status do ensaio atualizado.') }}>{s === 'Concluído' ? 'Concluir ensaio' : 'Interromper ensaio'}</button>)}</div>}
      </div></Modal>
    })()}</Notice.Provider>}
    {!modal && toast && <div role="status" className="fixed right-4 bottom-4 z-50 max-w-[calc(100%-2rem)] rounded-lg bg-graphite px-4 py-3 text-sm font-semibold text-white shadow-lg">{toast}</div>}
  </div>
}
