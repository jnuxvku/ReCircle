import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, Camera, Check, ChevronDown, CupSoda, Heart, Image as ImageIcon, Recycle, Search, Truck, Zap, Package, ShieldCheck } from 'lucide-react'
import { Btn, CatBadge, Chip, LangSwitch, MapCanvas, MaterialIcon, Screen, ScanIcon, Toast, pinHtml, useToast } from '../components'
import { LiveMap, toLatLng } from '../LiveMap'
import { useI18n } from '../i18n'
import { useData, useStore, type Draft } from '../store'
import { agoText, distText, fileToDataUrl, materialFor, materialText, postTitle } from '../helpers'
import { api, type ClassifyHint } from '../api'
import { SPOTS, WINDOWS, co2Of, round1, type Cat, type Material, type Post, type Role } from '../data'
import { cleanDecimal } from '../logic'
import type { Key } from '../i18n/en'

/* 01 Onboarding · Role */
export function Onboarding() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { role, setRole } = useStore()
  const [pick, setPick] = useState<Role>(role)
  const card = (r: Role, icon: React.ReactNode, title: string, sub: string) => (
    <button type="button" className={`role-card${pick === r ? ' on' : ''}`} onClick={() => setPick(r)} aria-pressed={pick === r}>
      <span className="role-ic">{icon}</span>
      <span className="role-tx">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <span className="role-check">{pick === r && <Check size={14} />}</span>
    </button>
  )
  return (
    <Screen
      tabs={false}
      topnav={false}
      className="onb"
      noLang
      right={<LangSwitch />}
      title=""
      footer={
        <>
          <Btn
            onClick={() => {
              setRole(pick)
              nav(pick === 'resident' ? '/home' : '/map')
            }}
          >
            {t('onb.continue')}
          </Btn>
        </>
      }
    >
      <div className="cols">
        <div className="col">
          <div className="onb-hero">
            <span className="logo-big"><Recycle size={44} /></span>
            <h2>{t('onb.title')}</h2>
            <p>{t('onb.sub')}</p>
          </div>
        </div>
        <div className="col">
          <p className="label">{t('onb.how')}</p>
          <div className="stack">
            {card('resident', <Package size={22} />, t('onb.resident'), t('onb.residentSub'))}
            {card('collector', <Truck size={22} />, t('onb.collector'), t('onb.collectorSub'))}
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* post list row, shared by home and desktop */
export function PostRow({ post, onClick, active }: { post: Post; onClick: () => void; active?: boolean }) {
  const { t } = useI18n()
  const { toggleFav } = useStore()
  const fav = post.saved
  return (
    <button type="button" className={`post-row${active ? ' active' : ''}`} onClick={onClick}>
      <span className="thumb"><MaterialIcon material={post.material} size={30} /></span>
      <span className="pr-main">
        <b className="pr-title">{postTitle(post, t)}</b>
        <small className="muted">{post.area} · {agoText(post, t)}</small>
        <span className="pr-meta">
          <CatBadge cat={post.cat} />
          <small className="muted">≈ {post.kg} kg</small>
        </span>
        <span className="pr-foot">
          {post.status === 'reserved' ? <span className="muted strong">{t('home.reserved')}</span> : <b className="green">{t('common.free')}</b>}
          <span
            className={`muted heart${fav ? ' on' : ''}`}
            role="button"
            tabIndex={0}
            aria-pressed={fav}
            aria-label="Save"
            onClick={(ev) => {
              ev.stopPropagation()
              toggleFav(post)
            }}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault()
                ev.stopPropagation()
                toggleFav(post)
              }
            }}
          >
            <Heart size={14} fill={fav ? 'currentColor' : 'none'} /> {post.saves}
          </span>
        </span>
      </span>
    </button>
  )
}

/* 02 Home · Nearby feed (+ 13 Desktop) */
export function Home() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { feed } = useData()
  const [filter, setFilter] = useState<'all' | Cat | 'near'>('all')
  const [focus, setFocus] = useState<string | null>('p2')
  const list = feed.filter((p) => (filter === 'all' ? true : filter === 'near' ? p.distM <= 1000 : p.cat === filter))
  const focused = feed.find((p) => p.id === focus)
  return (
    <Screen
      title={
        <span className="area-title">Hải Châu <ChevronDown size={18} /></span>
      }
      right={
        <>
          <button type="button" className="icon-btn" onClick={() => nav('/guide')} aria-label={t('home.search')}><Search size={20} /></button>
          <button type="button" className="icon-btn" aria-label="Notifications" onClick={() => nav('/notifications')}><Bell size={20} /></button>
        </>
      }
      className="home"
    >
      <div className="home-grid">
        <section className="home-list">
          <div className="banner-mint"><Recycle size={16} /> <span>{t('home.banner')}</span></div>
          <div className="chips">
            <Chip active={filter === 'all'} onClick={() => setFilter('all')}>{t('home.all')}</Chip>
            <Chip active={filter === 'recyclable'} onClick={() => setFilter('recyclable')}>{t('cat.recyclable')}</Chip>
            <Chip active={filter === 'food'} onClick={() => setFilter('food')}>{t('cat.food')}</Chip>
            <Chip active={filter === 'other'} onClick={() => setFilter('other')}>{t('cat.other')}</Chip>
            <Chip active={filter === 'near'} onClick={() => setFilter('near')}>{t('home.within1km')}</Chip>
          </div>
          <p className="count">{t('home.count', { n: list.length })}</p>
          {list.length === 0 && <p className="muted center pad">{t('home.empty')}</p>}
          <div className="list">
            {list.map((p) => (
              <PostRow key={p.id} post={p} active={focus === p.id} onClick={() => nav(`/post/${p.id}`)} />
            ))}
          </div>
        </section>
        <section className="home-map" aria-hidden={false}>
          <MapCanvas>
            <LiveMap
              markers={feed.map((p) => ({ id: p.id, at: toLatLng(p), html: pinHtml(p, focus === p.id), label: postTitle(p, t), onClick: () => setFocus(p.id) }))}
            />
            {focused && (
              <button type="button" className="map-card" onClick={() => nav(`/post/${focused.id}`)}>
                <span className="thumb sm"><MaterialIcon material={focused.material} size={20} /></span>
                <span><b>{postTitle(focused, t)}</b><small className="muted">≈ {focused.kg} kg · {distText(focused.distM)}</small></span>
              </button>
            )}
          </MapCanvas>
        </section>
      </div>
    </Screen>
  )
}

/* 03 Snap a photo */
export function Snap() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { setPhoto, startDraft, showError } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const analyze = async (photo: string | null, hint: ClassifyHint = 'ok') => {
    if (busy) return
    setBusy(true)
    setPhoto(photo)
    try {
      const r = await api.classify(photo, hint)
      if (r.status === 'ok' && r.cat !== 'hazard') {
        startDraft({ cat: r.cat, aiMaterial: r.material, material: r.material, kg: r.kg, qty: r.qty ?? 1, confidence: r.confidence, itemKey: r.itemKey, item: r.item })
        nav('/result')
      } else if (r.status === 'unsure') nav('/unsure', { state: { confidence: r.confidence } })
      else nav('/not-for-pickup')
    } catch (e) {
      showError(e)
      setBusy(false)
    }
  }
  const analyzeRef = useRef(analyze)
  analyzeRef.current = analyze
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') void analyzeRef.current(null, 'ok')
      if (e.key === '2') void analyzeRef.current(null, 'unsure')
      if (e.key === '3') void analyzeRef.current(null, 'rejected')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <Screen
      dark
      tabs={false}
      topnav={false}
      className="snap"
      close="/home"
      title={t('snap.title')}
      right={<button type="button" className="icon-btn" aria-label="Flash"><Zap size={20} /></button>}
    >
      <div className="viewfinder">
        <span className="vf-pill"><ScanIcon size={14} /> {t('snap.hint')}</span>
        <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
        <CupSoda size={120} strokeWidth={1.2} className="vf-ic" />
      </div>
      <p className="snap-tip">{t('snap.tip')}</p>
      <div className="shutter-row">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(ev) => {
            const f = ev.target.files?.[0]
            if (!f) return
            fileToDataUrl(f).then((src) => analyze(src), showError)
            ev.target.value = ''
          }}
        />
        <button type="button" className="sq-btn" onClick={() => fileRef.current?.click()} aria-label="Gallery"><ImageIcon size={22} /></button>
        <button type="button" className="shutter" onClick={() => void analyze(null)} aria-label="Shutter" disabled={busy} />
        <button type="button" className="sq-btn" onClick={() => nav('/guide')} aria-label="Sorting guide"><Recycle size={22} /></button>
      </div>
      <p className="snap-demo">{t('snap.demo')}</p>
      {busy && <div className="analyzing" role="status">{t('snap.analyzing')}</div>}
    </Screen>
  )
}

const TIPS: Record<Material, Key[]> = {
  pet: ['result.tip1', 'result.tip2', 'result.tip3'],
  alu: ['result.tipEmpty', 'result.tip3'],
  cardboard: ['guide.i2s'],
  paper: ['result.tipDry'],
  food: ['guide.i3s'],
  other: ['result.tipEmpty', 'result.tipDry'],
}
const itemText = (d: Draft, t: (k: Key) => string) => (d.itemKey ? t(d.itemKey) : (d.item ?? ''))
const withCat = (d: Draft, cat: Cat) => ({ cat, material: materialFor(cat, d.aiMaterial) })

/* 04 AI result · editable */
export function AIResult({ dim = false }: { dim?: boolean }) {
  const { t } = useI18n()
  const nav = useNavigate()
  const { draft, setDraft, photo } = useStore()
  const cats: Cat[] = ['recyclable', 'food', 'other']
  const label = (c: Cat) => (c === 'recyclable' ? t('cat.recyclable') : c === 'food' ? t('cat.food') : t('cat.other'))
  const co2 = round1(co2Of(draft.material, draft.kg))
  return (
    <Screen
      tabs={false}
      back={!dim}
      close={!dim ? '/home' : false}
      title={t('result.title')}
      className={dim ? 'dimmed' : ''}
      footer={!dim ? <Btn onClick={() => nav('/post/new')}>{t('result.next')}</Btn> : undefined}
    >
      <div className="cols">
        <div className="col">
          <div className="photo">
            <span className="ai-tag"><ScanIcon size={12} /> {t(draft.confidence === null ? 'result.byYou' : 'result.byAi')}</span>
            {photo ? <img className="photo-img" src={photo} alt="" /> : <MaterialIcon material={draft.material} size={64} />}
          </div>
        </div>
        <div className="col">
          <small className="muted">{t('result.weThink')}</small>
          <h2 className="res-title">{itemText(draft, t)}</h2>
          <div className="row gap"><CatBadge cat={draft.cat} /><small className="muted">{t('result.material', { m: materialText(draft.material, t) })}</small></div>
          {draft.confidence !== null && (
            <div className="conf">
              <div className="row between"><small>{t('result.confidence')}</small><b className="green">{draft.confidence}%</b></div>
              <div className="bar"><i style={{ width: `${draft.confidence}%` }} /></div>
            </div>
          )}
          <p className="label">{t('result.notRight')}</p>
          <div className="seg">
            {cats.map((c) => (
              <button key={c} type="button" className={draft.cat === c ? 'on' : ''} onClick={() => setDraft(withCat(draft, c))}>{label(c)}</button>
            ))}
          </div>
          <div className="card tips">
            <b>{t('result.before')}</b>
            {TIPS[draft.material].map((k) => (
              <p key={k}><Check size={14} className="green" /> {t(k)}</p>
            ))}
          </div>
          <div className="grid2">
            <div className="stat"><small className="muted">{t('result.estWeight')}</small><b>≈ {draft.kg} kg</b></div>
            <div className="stat"><small className="muted">{t('result.co2')}</small><b>{co2 ? `≈ ${co2} kg` : '—'}</b></div>
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* 05 AI unsure · follow-up */
export function AIUnsure() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { startDraft, photo, showError } = useStore()
  const confidence = (useLocation().state as { confidence?: number } | null)?.confidence ?? 52
  const [pick, setPick] = useState(0)
  const { text, show } = useToast()
  const opts: { t: 'unsure.o1' | 'unsure.o2' | 'unsure.o3'; s: 'unsure.o1s' | 'unsure.o2s' | 'unsure.o3s'; cat: Cat; material: Material; item: Key }[] = [
    { t: 'unsure.o1', s: 'unsure.o1s', cat: 'recyclable', material: 'other', item: 'unsure.o1' },
    { t: 'unsure.o2', s: 'unsure.o2s', cat: 'other', material: 'other', item: 'unsure.o2' },
    { t: 'unsure.o3', s: 'unsure.o3s', cat: 'food', material: 'food', item: 'unsure.o3item' },
  ]
  return (
    <>
      <AIResult dim />
      <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={t('unsure.title')}>
        <div className="sheet">
          <span className="grab" />
          <span className="pill-warn">{t('unsure.pill', { n: confidence })}</span>
          <h2>{t('unsure.title')}</h2>
          <p className="muted">{t('unsure.sub')}</p>
          <div className="stack">
            {opts.map((o, i) => (
              <button key={o.t} type="button" className={`opt${pick === i ? ' on' : ''}`} onClick={() => setPick(i)} aria-pressed={pick === i}>
                <span className="radio" />
                <span className="opt-tx"><b>{t(o.t)}</b><small className="muted">{t(o.s)}</small></span>
                <CatBadge cat={o.cat} />
              </button>
            ))}
          </div>
          <Btn
            onClick={() => {
              const o = opts[pick]
              startDraft({ cat: o.cat, aiMaterial: o.material, material: o.material, kg: 0.1, qty: 1, confidence: null, itemKey: o.item })
              nav('/result')
            }}
          >
            {t('common.confirm')}
          </Btn>
          <Btn
            variant="text"
            onClick={() => {
              api.sendToReviewer({ confidence, photo }).then(() => {
                show(t('unsure.sent'))
                window.setTimeout(() => nav('/home'), 1400)
              }, showError)
            }}
          >
            {t('unsure.reviewer')}
          </Btn>
        </div>
      </div>
      <Toast text={text} />
    </>
  )
}

/* 18 AI result · Not for pickup */
export function NotForPickup() {
  const { t } = useI18n()
  const nav = useNavigate()
  return (
    <Screen
      tabs={false}
      back
      close="/home"
      title={t('result.title')}
      footer={
        <>
          <Btn onClick={() => nav('/map?dropoff=1')}>{t('hazard.showMap')}</Btn>
          <Btn variant="text" onClick={() => nav('/unsure')}>{t('hazard.wrong')}</Btn>
        </>
      }
    >
      <div className="cols">
        <div className="col">
          <div className="photo"><Zap size={64} strokeWidth={1.4} /></div>
        </div>
        <div className="col">
          <small className="muted">{t('result.weThink')}</small>
          <h2 className="res-title">{t('hazard.item')}</h2>
          <div className="row gap"><CatBadge cat="other" /><CatBadge cat="hazard" /><small className="muted">91% </small></div>
          <div className="alert">
            <b>{t('hazard.title')}</b>
            <p>{t('hazard.body')}</p>
          </div>
          <div className="card">
            <b>{t('hazard.how')}</b>
            {(['hazard.s1', 'hazard.s2', 'hazard.s3'] as const).map((k, i) => (
              <p key={k} className="step"><span className="num">{i + 1}</span> {t(k)}</p>
            ))}
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* 06 Write a post */
export function WritePost() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { draft, setDraft, startDraft, act, busy, photo, setPhoto, showError } = useStore()
  const photoInput = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<string[]>(() => (photo ? [photo] : []))
  const cycle: Cat[] = ['recyclable', 'food', 'other']
  const [title, setTitle] = useState(draft.itemKey === 'result.item' ? t('post.p1.title') : itemText(draft, t))
  const [door, setDoor] = useState(true)
  const [qty, setQty] = useState(String(draft.qty))
  const [kg, setKg] = useState(String(draft.kg))
  const [win, setWin] = useState(0)
  const [spot, setSpot] = useState(0)
  const valid = title.trim() !== '' && Number(qty) >= 1 && Number(kg) >= 0.01
  return (
    <Screen
      tabs={false}
      back
      title={t('write.title')}
      footer={
        <Btn
          disabled={!valid || busy}
          onClick={async () => {
            const body = { title: title.trim(), cat: draft.cat, material: draft.material, qty: Number(qty), kg: Number(kg), windowIdx: win, door, photos, ...SPOTS[spot] }
            if (!(await act('resident', () => api.createPost('resident', body)))) return
            startDraft(null)
            setPhoto(null)
            nav('/pickups')
          }}
        >
          {t('write.submit')}
        </Btn>
      }
    >
      <div className="cols">
        <div className="col">
          <div className="photos">
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={async (ev) => {
                const files = Array.from(ev.target.files ?? []).slice(0, 5 - photos.length)
                ev.target.value = ''
                try {
                  const next = await Promise.all(files.map((f) => fileToDataUrl(f)))
                  setPhotos((p) => [...p, ...next].slice(0, 5))
                } catch (e) {
                  showError(e)
                }
              }}
            />
            <button type="button" className="ph" onClick={() => photoInput.current?.click()} disabled={photos.length >= 5} aria-label={t('write.addPhoto')}>
              <Camera size={18} />
              <small>{photos.length}/5</small>
            </button>
            {photos.length === 0 && <span className="ph ai"><span className="ai-mini">AI</span><MaterialIcon material={draft.material} size={22} /></span>}
            {photos.map((src, i) => (
              <span key={i} className="ph has-img">
                <img src={src} alt="" />
                <button type="button" className="ph-x" aria-label={t('write.removePhoto')} onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}>×</button>
              </span>
            ))}
          </div>
          <label className="field">
            <span>{t('write.fTitle')}</span>
            <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <div className="field">
            <span>{t('write.fCategory')}</span>
            <div className="cat-row">
              <CatBadge cat={draft.cat} />
              <small className="muted">{draft.confidence !== null && draft.material === draft.aiMaterial ? t('write.setByAi', { m: materialText(draft.material, t) }) : materialText(draft.material, t)}</small>
              <button type="button" className="link" onClick={() => setDraft(withCat(draft, cycle[(cycle.indexOf(draft.cat) + 1) % cycle.length]))}>{t('common.change')}</button>
            </div>
          </div>
          <div className="grid2">
            <label className="field">
              <span>{t('write.fQty')}</span>
              <input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, '').slice(0, 4))} />
            </label>
            <label className="field">
              <span>{t('write.fWeight')}</span>
              <input inputMode="decimal" value={kg} onChange={(e) => setKg(cleanDecimal(e.target.value))} />
            </label>
          </div>
        </div>
        <div className="col">
          <label className="field">
            <span>{t('write.fWindow')}</span>
            <select value={win} onChange={(e) => setWin(Number(e.target.value))}>
              {WINDOWS.map((w, i) => <option key={w.key} value={i}>{t(w.key)}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t('write.fSpot')}</span>
            <select value={spot} onChange={(e) => setSpot(Number(e.target.value))}>
              {SPOTS.map((x, i) => <option key={x.address} value={i}>{x.address}</option>)}
            </select>
          </label>
          <p className="note"><ShieldCheck size={14} /> {t('write.approx')}</p>
          <div className="row between toggle-row">
            <span><b>{t('write.door')}</b><small className="muted block">{t('write.doorSub')}</small></span>
            <button type="button" role="switch" aria-checked={door} className={`switch${door ? ' on' : ''}`} onClick={() => setDoor(!door)} />
          </div>
        </div>
      </div>
    </Screen>
  )
}
