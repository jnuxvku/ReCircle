import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  CupSoda,
  FileText,
  Globe,
  House,
  Leaf,
  Map as MapIcon,
  Package,
  Recycle,
  Search,
  Sprout,
  Truck,
  X,
} from 'lucide-react'
import { LANGS, useI18n } from './i18n'
import { useStore } from './store'
import type { Key } from './i18n/en'
import type { Cat, Material, Post } from './data'
import { postTitle } from './helpers'

/* ---------- small pieces ---------- */

export function ScanIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 8V5a2 2 0 0 1 2-2h3" />
      <path d="M16 3h3a2 2 0 0 1 2 2v3" />
      <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
      <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
      <circle cx="12" cy="12" r="3.2" />
    </svg>
  )
}

export function MaterialIcon({ material, size = 26 }: { material: Material; size?: number }) {
  const p = { size, strokeWidth: 1.8 }
  if (material === 'pet') return <CupSoda {...p} />
  if (material === 'cardboard') return <Package {...p} />
  if (material === 'paper') return <FileText {...p} />
  if (material === 'food') return <Leaf {...p} />
  return <Recycle {...p} />
}

export function CatBadge({ cat }: { cat: Cat }) {
  const { t } = useI18n()
  const key: Key = cat === 'recyclable' ? 'cat.recyclable' : cat === 'food' ? 'cat.food' : cat === 'hazard' ? 'cat.hazard' : 'cat.other'
  return <span className={`badge badge-${cat}`}><i className="dot" />{t(key)}</span>
}

export function Btn({ children, variant = 'primary', onClick, disabled, className = '' }: { children: ReactNode; variant?: 'primary' | 'ghost' | 'dark' | 'outline' | 'text'; onClick?: () => void; disabled?: boolean; className?: string }) {
  return (
    <button type="button" className={`btn btn-${variant} ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`chip${active ? ' active' : ''}`} onClick={onClick}>
      {children}
    </button>
  )
}

export function Toast({ text }: { text: string | null }) {
  if (!text) return null
  return <div className="toast" role="status">{text}</div>
}

export function useToast() {
  const [text, setText] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const show = (s: string) => {
    setText(s)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setText(null), 2200)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return { text, show }
}

/* ---------- language switcher (globe → EN / VI / KO) ---------- */


/* ---------- flags (inline SVG so they render on every OS) ---------- */

export function Flag({ code }: { code: string }) {
  const common = { width: 20, height: 14, viewBox: '0 0 20 14', className: 'flag', 'aria-hidden': true } as const
  if (code === 'vi')
    return (
      <svg {...common}>
        <rect width="20" height="14" fill="#da251d" />
        <polygon fill="#ffff00" points="10,2.6 11.2,6 14.8,6 11.9,8.1 13,11.5 10,9.4 7,11.5 8.1,8.1 5.2,6 8.8,6" />
      </svg>
    )
  if (code === 'ko')
    return (
      <svg {...common}>
        <rect width="20" height="14" fill="#fff" />
        <path d="M6.5 7a3.5 3.5 0 0 1 7 0z" fill="#cd2e3a" />
        <path d="M6.5 7a3.5 3.5 0 0 0 7 0z" fill="#0047a0" />
        <g stroke="#000" strokeWidth="0.9">
          <path d="M2.2 2.6l2 -1.2M2.8 3.6l2 -1.2M3.4 4.6l2 -1.2" />
          <path d="M15.8 2.6l-2 -1.2M15.2 3.6l-2 -1.2M14.6 4.6l-2 -1.2" />
          <path d="M2.2 11.4l2 1.2M2.8 10.4l2 1.2M3.4 9.4l2 1.2" />
          <path d="M15.8 11.4l-2 1.2M15.2 10.4l-2 1.2M14.6 9.4l-2 1.2" />
        </g>
      </svg>
    )
  return (
    <svg {...common}>
      <rect width="20" height="14" fill="#012169" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#fff" strokeWidth="2.4" />
      <path d="M0 0L20 14M20 0L0 14" stroke="#c8102e" strokeWidth="1" />
      <path d="M10 0V14M0 7H20" stroke="#fff" strokeWidth="4" />
      <path d="M10 0V14M0 7H20" stroke="#c8102e" strokeWidth="2.2" />
    </svg>
  )
}

export function LangSwitch({ compact = false, mini = false }: { compact?: boolean; mini?: boolean }) {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])
  return (
    <div className="lang" ref={ref}>
      <button type="button" className={`lang-btn${compact ? ' compact' : ''}${mini ? ' mini' : ''}`} aria-haspopup="listbox" aria-expanded={open} aria-label={t('lang.label')} onClick={() => setOpen((o) => !o)}>
        {!mini && <Globe size={16} />}
        <Flag code={lang} />
        {!mini && <span>{lang.toUpperCase()}</span>}
        <ChevronDown size={14} />
      </button>
      {open && (
        <ul className="lang-menu" role="listbox">
          {LANGS.map((l) => (
            <li key={l.code} role="option" aria-selected={l.code === lang}>
              <button
                type="button"
                className={l.code === lang ? 'on' : ''}
                onClick={() => {
                  setLang(l.code)
                  setOpen(false)
                }}
              >
                <span className="lang-item">
                  <Flag code={l.code} />
                  {l.label}
                </span>
                {l.code === lang && <Check size={15} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- navigation ---------- */

export function TabBar() {
  const { t } = useI18n()
  const { role } = useStore()
  const nav = useNavigate()
  const item = (to: string, icon: ReactNode, label: string) => (
    <NavLink to={to} className={({ isActive }) => `tab${isActive ? ' on' : ''}`}>
      {icon}
      <span>{label}</span>
    </NavLink>
  )
  return (
    <nav className="tabbar" aria-label="Main">
      {item('/home', <House size={22} />, t('nav.home'))}
      {item('/map', <MapIcon size={22} />, t('nav.map'))}
      <button type="button" className="fab" aria-label={t('nav.share')} onClick={() => nav('/snap')}>
        <ScanIcon />
      </button>
      {item('/pickups', <Truck size={22} />, role === 'collector' ? t('nav.pickups') : t('nav.myShares'))}
      {item('/impact', <Sprout size={22} />, t('nav.impact'))}
    </nav>
  )
}

export function TopNav() {
  const { t } = useI18n()
  const { role } = useStore()
  const nav = useNavigate()
  const link = (to: string, label: string) => (
    <NavLink to={to} className={({ isActive }) => `tn-link${isActive ? ' on' : ''}`}>
      {label}
    </NavLink>
  )
  return (
    <header className="topnav">
      <button type="button" className="tn-logo" onClick={() => nav('/home')}>
        <span className="logo-mark"><Recycle size={20} /></span>
        <b>{t('app.name')}</b>
      </button>
      <nav className="tn-links">
        {link('/home', t('nav.nearby'))}
        {link('/map', t('nav.map'))}
        {link('/pickups', role === 'collector' ? t('nav.pickups') : t('nav.myShares'))}
        {link('/impact', t('nav.impact'))}
      </nav>
      <button type="button" className="tn-search" onClick={() => nav('/guide')}>
        <Search size={16} />
        <span>{t('home.search')}</span>
      </button>
      <LangSwitch compact />
      <button type="button" className="icon-btn" aria-label="Notifications" onClick={() => nav('/notifications')}><Bell size={20} /></button>
      <button type="button" className="btn btn-primary tn-share" onClick={() => nav('/snap')}>{t('nav.share')}</button>
      <span className="avatar">IS</span>
    </header>
  )
}

/* ---------- screen shell ---------- */

export function Screen({
  title,
  back,
  onBack,
  close,
  right,
  tabs = true,
  topnav = true,
  noLang = false,
  wide = false,
  footer,
  dark = false,
  children,
  className = '',
}: {
  title?: ReactNode
  back?: boolean
  onBack?: () => void
  close?: boolean | string
  right?: ReactNode
  tabs?: boolean
  topnav?: boolean
  noLang?: boolean
  wide?: boolean
  footer?: ReactNode
  dark?: boolean
  children: ReactNode
  className?: string
}) {
  const nav = useNavigate()
  const { t } = useI18n()
  const loc = useLocation()
  const goBack = () => (onBack ? onBack() : nav(-1))
  const hasHeader = title !== undefined || back || close || right
  return (
    <div className={`shell${wide ? ' wide' : ''}`}>
      {topnav && <TopNav />}
      <main className={`screen${tabs ? ' with-tabs' : ''}${dark ? ' dark' : ''} ${className}`} key={loc.pathname}>
        {hasHeader && (
          <header className="hdr">
            <div className="hdr-l">
              {back && (
                <button type="button" className="icon-btn" onClick={goBack} aria-label={t('common.back')}>
                  <ChevronLeft size={22} />
                </button>
              )}
            </div>
            <h1 className="hdr-t">{title}</h1>
            <div className="hdr-r">
              {right}
              {!noLang && (
                <span className="hdr-lang">
                  <LangSwitch compact mini />
                </span>
              )}
              {close && (
                <button type="button" className="icon-btn" onClick={() => (typeof close === 'string' ? nav(close) : nav('/home'))} aria-label={t('common.close')}>
                  <X size={20} />
                </button>
              )}
            </div>
          </header>
        )}
        <div className="body">{children}</div>
        {footer && <div className="footer">{footer}</div>}
      </main>
      {tabs && <TabBar />}
    </div>
  )
}

/* ---------- map ---------- */

export function MapCanvas({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`map ${className}`}>
      <svg className="map-bg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <rect width="400" height="560" fill="#EEF0EA" />
        <rect x="26" y="300" width="120" height="110" rx="10" fill="#DDEBD3" />
        <rect x="248" y="70" width="60" height="70" rx="10" fill="#DDEBD3" />
        <path d="M330 0 C 300 120, 360 200, 322 300 C 296 380, 350 470, 330 560 L 400 560 L 400 0 Z" fill="#D2E4F5" />
        <g stroke="#fff" strokeWidth="9" strokeLinecap="round">
          <path d="M0 120 H400" />
          <path d="M0 250 H330" />
          <path d="M0 390 H330" />
          <path d="M0 500 H330" />
          <path d="M80 0 V560" />
          <path d="M190 0 V560" />
          <path d="M270 0 V560" />
          <path d="M0 40 L220 250" strokeWidth="12" />
        </g>
      </svg>
      {children}
    </div>
  )
}

export function Pin({ post, active, onClick }: { post: Post; active?: boolean; onClick?: () => void }) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      className={`pin pin-${post.cat}${active ? ' active' : ''}`}
      style={{ left: `${post.pos.x}%`, top: `${post.pos.y}%` }}
      onClick={onClick}
      aria-pressed={active}
      aria-label={postTitle(post, t)}
    >
      <MaterialIcon material={post.material} size={active ? 22 : 18} />
    </button>
  )
}

