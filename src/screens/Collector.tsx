import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Calendar, Check, ChevronRight, Gift, Heart, MapPin, Minus, Navigation, Plus, Receipt, Scale, Search, SlidersHorizontal, Truck, Camera } from 'lucide-react'
import { Btn, CatBadge, Chip, MapCanvas, MaterialIcon, Screen, Toast, dotHtml, pinHtml, useToast } from '../components'
import { LiveMap, toLatLng, type MapMarker } from '../LiveMap'
import { splitByEstimate } from '../logic'
import { useI18n } from '../i18n'
import { useStore, type Sorted } from '../store'
import { agoText, postDesc, postTitle } from '../helpers'
import { DROPOFFS, co2Of, round1 } from '../data'
import type { Key } from '../i18n/en'

/* 07 Map · Find pickups (+ drop-off layer) */
export function MapScreen() {
  const { t } = useI18n()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const dropMode = params.get('dropoff') === '1'
  const { posts, selected, toggleSelected, setRouteIds, setRole, favs } = useStore()
  const [filter, setFilter] = useState<'all' | 'recyclable' | 'food' | 'other' | '2kg' | 'now' | 'near'>('all')
  const [moreFilters, setMoreFilters] = useState(false)
  const [focus, setFocus] = useState<string>('p2')
  const feed = posts.filter((p) => p.owner === 'other')
  const shown = feed.filter((p) => (filter === 'all' ? true : filter === 'recyclable' || filter === 'food' || filter === 'other' ? p.cat === filter : filter === '2kg' ? p.kg >= 2 : filter === 'near' ? p.distM <= 1000 : p.status === 'posted'))
  const chosen = feed.filter((p) => selected.includes(p.id))
  const kg = round1(chosen.reduce((s, p) => s + p.kg, 0))
  const km = round1(chosen.length * 0.8)
  const focused = feed.find((p) => p.id === focus)
  const markers: MapMarker[] = dropMode
    ? [
        ...DROPOFFS.map((d) => ({ id: d.id, at: toLatLng(d.pos), html: dotHtml('dropoff'), label: t(d.nameKey) })),
        { id: 'me', at: toLatLng({ x: 50, y: 86 }), html: dotHtml('me') },
      ]
    : [
        ...shown.map((p) => ({
          id: p.id,
          at: toLatLng(p.pos),
          html: pinHtml(p, selected.includes(p.id)),
          label: postTitle(p, t),
          onClick: () => {
            setFocus(p.id)
            if (p.status === 'posted') toggleSelected(p.id)
          },
        })),
        { id: 'me', at: toLatLng({ x: 50, y: 86 }), html: dotHtml('me') },
      ]
  return (
    <Screen wide className="mapscreen" footer={undefined}>
      <div className="map-top">
        <div className="searchbar"><Search size={18} /><span>{t('map.search')}</span><button type="button" className={`icon-btn bare${moreFilters ? ' on' : ''}`} aria-pressed={moreFilters} aria-label="Filters" onClick={() => setMoreFilters((v) => !v)}><SlidersHorizontal size={18} /></button></div>
        {dropMode ? (
          <p className="map-hint"><MapPin size={14} /> {t('map.dropoffTitle')}</p>
        ) : (
          <div className="chips">
            <Chip active={filter === 'all'} onClick={() => setFilter('all')}>{t('home.all')}</Chip>
            <Chip active={filter === 'recyclable'} onClick={() => setFilter('recyclable')}>{t('cat.recyclable')}</Chip>
            <Chip active={filter === '2kg'} onClick={() => setFilter('2kg')}>{t('map.f2kg')}</Chip>
            <Chip active={filter === 'now'} onClick={() => setFilter('now')}>{t('map.fNow')}</Chip>
            {moreFilters && (
              <>
                <Chip active={filter === 'food'} onClick={() => setFilter('food')}>{t('cat.food')}</Chip>
                <Chip active={filter === 'other'} onClick={() => setFilter('other')}>{t('cat.other')}</Chip>
                <Chip active={filter === 'near'} onClick={() => setFilter('near')}>{t('home.within1km')}</Chip>
              </>
            )}
          </div>
        )}
      </div>
      <MapCanvas className="map-full">
        <LiveMap markers={markers} />
        <div className="map-bottom">
          {dropMode ? (
            DROPOFFS.map((d) => (
              <div key={d.id} className="map-card static">
                <span className="thumb sm"><MapPin size={20} /></span>
                <span><b>{t(d.nameKey)}</b><small className="muted">{t(d.subKey)}</small></span>
              </div>
            ))
          ) : (
            <>
              {focused && (
                <button type="button" className="map-card" onClick={() => nav(`/post/${focused.id}`)}>
                  <span className="thumb sm"><MaterialIcon material={focused.material} size={22} /></span>
                  <span className="mc-tx">
                    <b>{postTitle(focused, t)}</b>
                    <small className="muted">{focused.area} · {focused.distM} m · {agoText(focused, t)}</small>
                    <span className="row gap"><CatBadge cat={focused.cat} /><small className="muted">≈ {focused.kg} kg</small></span>
                    <span className="row between"><b className="green">{focused.status === 'reserved' ? t('home.reserved') : t('common.free')}</b><span className="muted heart"><Heart size={14} fill={favs.includes(focused.id) ? 'currentColor' : 'none'} /> {focused.saves + (favs.includes(focused.id) ? 1 : 0)}</span></span>
                  </span>
                </button>
              )}
              {chosen.length > 0 ? (
                <div className="sel-bar">
                  <span><b>{t('map.selected', { n: chosen.length })}</b><small>{t('map.summary', { kg, km })}</small></span>
                  <button
                    type="button"
                    className="btn btn-primary sm"
                    onClick={() => {
                      setRole('collector')
                      setRouteIds(chosen.map((p) => p.id))
                      nav('/route')
                    }}
                  >
                    {t('map.plan')}
                  </button>
                </div>
              ) : (
                <p className="map-hint light">{shown.length === 0 ? t('map.empty') : t('map.hint')}</p>
              )}
            </>
          )}
        </div>
      </MapCanvas>
    </Screen>
  )
}

/* 08 Post detail */
export function PostDetail() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { id } = useParams()
  const { getPost, favs, toggleFav } = useStore()
  const p = getPost(id ?? '')
  const fav = p ? favs.includes(p.id) : false
  const [shot, setShot] = useState(0)
  if (!p) return <Screen back title="">—</Screen>
  const co2 = round1(co2Of(p.material, p.kg))
  const reserved = p.status !== 'posted'
  return (
    <Screen
      tabs={false}
      back
      title=""
      right={<button type="button" className={`icon-btn${fav ? ' fav' : ''}`} onClick={() => p && toggleFav(p.id)} aria-label="Save" aria-pressed={fav}><Heart size={20} fill={fav ? 'currentColor' : 'none'} /></button>}
      className="detail"
      footer={
        <div className="detail-foot">
          <span><b className="green big">{t('common.free')}</b><small className="muted block">{t('detail.saves', { x: co2 })}</small></span>
          <Btn onClick={() => nav(`/reserve/${p.id}`)} disabled={reserved}>{reserved ? t('home.reserved') : t('detail.reserve')}</Btn>
        </div>
      }
    >
      <div className="hero-img">
        {p.photos?.length ? <img src={p.photos[shot] ?? p.photos[0]} alt="" /> : <MaterialIcon material={p.material} size={72} />}
      </div>
      {p.photos && p.photos.length > 1 && (
        <div className="thumbs">
          {p.photos.map((src, i) => (
            <button key={i} type="button" className={i === shot ? 'on' : ''} onClick={() => setShot(i)} aria-label={`Photo ${i + 1}`}>
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className="giver">
        <span className="avatar">{p.giver.split(' ').map((w) => w[0]).join('')}</span>
        <span><b>{p.giver}</b><small className="muted block">{p.area}, Da Nang</small></span>
        <span className="giver-r"><small className="green">{t('post.shares', { n: p.giverShares })}</small><small className="muted block">{t('post.trusted')}</small></span>
      </div>
      <h2 className="res-title">{postTitle(p, t)}</h2>
      <div className="row gap"><CatBadge cat={p.cat} /><small className="muted">{agoText(p, t)} · {t('post.saved', { n: p.saves + (fav ? 1 : 0) })}</small></div>
      <p className="desc">{postDesc(p, t)}</p>
      <dl className="facts">
        <div><dt>{t('detail.qty')}</dt><dd>{p.qty} {t('write.pcs')} · ≈ {p.kg} kg</dd></div>
        <div><dt>{t('detail.window')}</dt><dd>{t('write.window1')}</dd></div>
        <div><dt>{t('detail.type')}</dt><dd>{t('detail.leftDoor')}</dd></div>
        <div><dt>{t('detail.distance')}</dt><dd>{t('detail.fromYou', { m: p.distM })}</dd></div>
      </dl>
      <p className="label">{t('detail.approx')}</p>
      <MapCanvas className="mini-map">
        <LiveMap interactive={false} fit={[toLatLng(p.pos)]} zoom={15} circle={{ center: toLatLng(p.pos), radius: 150 }} />
      </MapCanvas>
    </Screen>
  )
}

/* 09 Reserve pickup */
const SLOTS = ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30']
export function Reserve() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { id } = useParams()
  const { getPost, reserve, setStatus, setRole } = useStore()
  const p = getPost(id ?? '')
  const [dayIdx, setDayIdx] = useState(0)
  const [slot, setSlot] = useState('18:00')
  const [msg, setMsg] = useState('')
  if (!p) return <Screen back title="">—</Screen>
  const dayKeys = ['day.sun', 'day.mon', 'day.tue', 'day.wed', 'day.thu', 'day.fri', 'day.sat'] as const
  const days = [0, 1, 2, 3].map((i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return { i, date: d.getDate(), key: dayKeys[d.getDay()] as Key }
  })
  return (
    <Screen
      tabs={false}
      back
      title={t('reserve.title')}
      footer={
        <Btn
          onClick={() => {
            setRole('collector')
            reserve(p.id, slot)
            setStatus(p.id, 'reserved')
            nav('/pickups')
          }}
        >
          {t('reserve.confirm')}
        </Btn>
      }
    >
      <div className="card mini">
        <span className="thumb sm"><MaterialIcon material={p.material} size={22} /></span>
        <span><b>{postTitle(p, t)}</b><span className="row gap"><CatBadge cat={p.cat} /><small className="muted">{p.area} · {p.distM} m</small></span></span>
      </div>
      <p className="label">{t('reserve.day')}</p>
      <div className="days">
        {days.map((d) => (
          <button key={d.i} type="button" className={`day${dayIdx === d.i ? ' on' : ''}`} onClick={() => setDayIdx(d.i)}>
            <small>{d.i === 0 ? t('reserve.today') : t(d.key)}</small>
            <b>{d.date}</b>
          </button>
        ))}
      </div>
      <div className="row between"><p className="label">{t('reserve.time')}</p><small className="muted">{t('reserve.window', { w: '17:00 – 20:00' })}</small></div>
      <div className="slots">
        {SLOTS.map((s, i) => (
          <button key={s} type="button" disabled={i === 0 && dayIdx === 0} className={`slot${slot === s ? ' on' : ''}`} onClick={() => setSlot(s)}>{s}</button>
        ))}
      </div>
      <label className="field">
        <span>{t('reserve.msg')}</span>
        <input value={msg} placeholder={t('reserve.msgPh')} onChange={(e) => setMsg(e.target.value)} />
      </label>
      <div className="banner-mint big">
        <Gift size={22} />
        <span><b>{t('reserve.points')}</b><small className="block">{t('reserve.pointsSub')}</small></span>
      </div>
    </Screen>
  )
}

/* 10 Optimized route */
export function RouteScreen() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { routeStops, routeKm, routeMin } = useStore()
  const totalKg = round1(routeStops.reduce((s, r) => s + r.kg, 0))
  const totalCo2 = round1(routeStops.reduce((s, r) => s + co2Of(r.post.material, r.kg), 0))
  const start = toLatLng({ x: 9, y: 10 })
  const end = toLatLng({ x: 82, y: 72 })
  const routeLine = [start, ...routeStops.map((r) => toLatLng(r.post.pos)), end]
  const routeMarkers: MapMarker[] = [
    { id: 'start', at: start, html: dotHtml('start') },
    ...routeStops.map((r, i) => ({ id: r.post.id, at: toLatLng(r.post.pos), html: dotHtml('stop', i + 1) })),
    { id: 'end', at: end, html: dotHtml('end') },
  ]
  return (
    <Screen wide back title="" tabs={false} topnav className="routescreen" footer={undefined}>
      <div className="route-grid">
        <MapCanvas className="route-map">
          <LiveMap markers={routeMarkers} line={routeLine} fit={routeLine} />
        </MapCanvas>
        <section className="route-sheet">
          <span className="grab" />
          <div className="row between">
            <h2>{t('route.title')}</h2>
            <span className="badge-opt">{t('route.optimized')}</span>
          </div>
          <small className="muted">{t('route.summary', { n: routeStops.length, km: routeKm, min: routeMin })}</small>
          {routeStops.length === 0 && <p className="muted">{t('route.empty')}</p>}
          <ol className="stops">
            {routeStops.map((r, i) => (
              <li key={r.post.id}>
                <span className="num">{i + 1}</span>
                <span className="st-tx"><b>{postTitle(r.post, t)}</b><small className="muted">{r.post.area} · {r.time}</small></span>
                <span className="kg">{r.kg} kg</span>
              </li>
            ))}
            <li>
              <span className="num dealer"><Truck size={14} /></span>
              <span className="st-tx"><b>{t('route.dropoff')}</b><small className="muted">{t('route.dealer')}</small></span>
            </li>
          </ol>
          <p className="banner-mint"><Check size={14} /> {t('route.total', { kg: totalKg, co2: totalCo2 })}</p>
          <Btn disabled={!routeStops.length} onClick={() => nav(`/pickup/${routeStops[0].post.id}/complete`)}><Navigation size={16} /> {t('route.start')}</Btn>
        </section>
      </div>
    </Screen>
  )
}

/* 14 Pickups tab · Collector */
export function CollectorPickups() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { pickups, getPost, setRouteIds, completed } = useStore()
  const [tab, setTab] = useState<'today' | 'up' | 'done'>('today')
  const items = pickups.filter((p) => !completed[p.postId]).map((p) => ({ ...p, post: getPost(p.postId) })).filter((x) => x.post)
  const doneItems = pickups.filter((p) => completed[p.postId]).map((p) => ({ ...p, post: getPost(p.postId) })).filter((x) => x.post)
  const kg = round1(items.reduce((s, x) => s + (x.post?.kg ?? 0), 0))
  const first = items[0]?.time ?? '--:--'
  const list = tab === 'today' ? items : tab === 'done' ? doneItems : []
  return (
    <Screen title={t('pickups.title')} right={<button type="button" className="icon-btn" aria-label="Calendar"><Calendar size={20} /></button>} className="pickups">
      <div className="seg">
        <button type="button" className={tab === 'today' ? 'on' : ''} onClick={() => setTab('today')}>{t('pickups.today', { n: items.length })}</button>
        <button type="button" className={tab === 'up' ? 'on' : ''} onClick={() => setTab('up')}>{t('pickups.upcoming', { n: 0 })}</button>
        <button type="button" className={tab === 'done' ? 'on' : ''} onClick={() => setTab('done')}>{t('pickups.done')}</button>
      </div>
      {items.length > 0 && tab === 'today' && (
        <div className="dark-banner">
          <span><b>{t('pickups.banner', { n: items.length })}</b><small>{t('pickups.bannerSub', { kg, km: round1(items.length * 1.35), t: first })}</small></span>
          <button type="button" className="btn btn-primary sm" onClick={() => { setRouteIds(items.map((x) => x.postId)); nav('/route') }}>{t('pickups.viewRoute')}</button>
        </div>
      )}
      <div className="list">
        {list.length === 0 && <p className="muted center pad">{t('pickups.empty')}</p>}
        {list.map((x) => (
          <button key={x.postId} type="button" className="pk-row" onClick={() => nav(`/pickup/${x.postId}/complete`)}>
            <span className="pk-time"><b>{x.time}</b><small className="muted">{t('pickups.todayLabel')}</small></span>
            <span className="pk-main">
              <b>{postTitle(x.post!, t)}</b>
              <small className="muted">{x.post!.area} · {x.post!.distM} m · {x.hand ? t('pickups.hand') : t('pickups.door')}</small>
              <span className="row gap"><CatBadge cat={x.post!.cat} /><span className={`badge ${x.status === 'confirmed' ? 'badge-ok' : 'badge-wait'}`}>{x.status === 'confirmed' ? <><Check size={11} /> {t('pickups.confirmed')}</> : t('pickups.waiting')}</span></span>
            </span>
            <ChevronRight size={16} className="muted" />
          </button>
        ))}
      </div>
      <p className="note"><MapPin size={14} /> {t('pickups.exact')}</p>
    </Screen>
  )
}

/* 15 Complete pickup · Collector */
export function CompletePickup() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { id } = useParams()
  const { getPost, routeStops, completePickup, setStatus } = useStore()
  const p = getPost(id ?? '')
  const idx = Math.max(0, routeStops.findIndex((r) => r.post.id === id))
  const [kg, setKg] = useState<number>(p?.kg ?? 0.4)
  const [scale, setScale] = useState(false)
  const [sorted, setSorted] = useState<Sorted>('yes')
  const [photo, setPhoto] = useState(true)
  const { text, show } = useToast()
  if (!p) return <Screen back title="">—</Screen>
  const presets: { label: string; kg: number; sub?: Key }[] = [
    { label: `${p.kg} kg`, kg: p.kg, sub: 'complete.asEst' },
    { label: '≈ 1 kg', kg: 1, sub: 'complete.small' },
    { label: '≈ 3 kg', kg: 3, sub: 'complete.big' },
    { label: '≈ 8 kg', kg: 8, sub: 'complete.sack' },
  ]
  const step = (d: number) => setKg((v) => Math.max(0.1, round1(v + d)))
  return (
    <Screen
      tabs={false}
      back
      title={t('complete.stop', { i: idx + 1, n: Math.max(routeStops.length, 1) })}
      footer={
        <>
          <Btn
            onClick={() => {
              completePickup(p.id, { kg, sorted })
              if (p.id === 'p1') setStatus('m1', 'pickedUp')
              nav(`/picked-up/${p.id}`)
            }}
          >
            {t('complete.submit')}
          </Btn>
          <Btn variant="text" onClick={() => show(t('complete.reported'))}>{t('complete.report')}</Btn>
        </>
      }
    >
      <div className="card mini">
        <span className="thumb sm"><MaterialIcon material={p.material} size={22} /></span>
        <span><b>{postTitle(p, t)}</b><small className="muted block">{p.giver} · {p.area}</small></span>
      </div>
      <p className="label">{t('complete.photo')}</p>
      <div className="photos">
        <button type="button" className={`ph${photo ? ' ai' : ''}`} onClick={() => setPhoto(!photo)} aria-pressed={photo}>
          <MaterialIcon material={p.material} size={22} />
          {photo && <span className="ph-ok"><Check size={10} /></span>}
        </button>
        <span className="ph"><Camera size={18} /><small>{t('complete.add')}</small></span>
      </div>
      <div className="row between"><p className="label">{t('complete.weight')}</p><span className="pill-ai">{t('complete.aiEst', { kg: p.kg })}</span></div>
      <div className="presets">
        {presets.map((x) => (
          <button key={x.label} type="button" className={`preset${kg === x.kg ? ' on' : ''}`} onClick={() => setKg(x.kg)}>
            <b>{x.label}</b><small>{t(x.sub!)}</small>
          </button>
        ))}
      </div>
      <div className="stepper">
        <button type="button" onClick={() => step(-0.1)} aria-label="-"><Minus size={18} /></button>
        <b>{kg.toFixed(1)} <small>kg</small></b>
        <button type="button" onClick={() => step(0.1)} aria-label="+"><Plus size={18} /></button>
      </div>
      <div className="row between toggle-row">
        <span className="row gap"><Scale size={18} /><span><b>{t('complete.scale')}</b><small className="muted block">{t('complete.scaleSub')}</small></span></span>
        <button type="button" role="switch" aria-checked={scale} className={`switch${scale ? ' on' : ''}`} onClick={() => setScale(!scale)} />
      </div>
      <p className="label">{t('complete.sorted')}</p>
      <div className="seg">
        {(['yes', 'partly', 'no'] as Sorted[]).map((s) => (
          <button key={s} type="button" className={sorted === s ? 'on' : ''} onClick={() => setSorted(s)}>{t(`complete.${s}` as Key)}</button>
        ))}
      </div>
      <p className="banner-mint"><Gift size={14} /> {t('complete.points', { co2: round1(co2Of(p.material, kg)) })}</p>
      <Toast text={text} />
    </Screen>
  )
}

/* 20 Drop-off at scrap dealer · Collector */
export function DropOff() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { routeStops, dropoff, setScaleKg, confirmDropoff } = useStore()
  const [receipt, setReceipt] = useState(false)
  const est = round1(routeStops.reduce((s, r) => s + r.kg, 0))
  const split = splitByEstimate(dropoff.scaleKg, routeStops)
  const finals = routeStops.map((r, i) => ({ r, final: split[i].finalKg }))
  const co2 = round1(finals.reduce((s, f) => s + co2Of(f.r.post.material, f.final), 0))
  return (
    <Screen
      tabs={false}
      back
      title={t('drop.title')}
      footer={
        <Btn
          onClick={() => {
            confirmDropoff()
            nav('/impact')
          }}
        >
          {t('drop.confirm')}
        </Btn>
      }
    >
      <div className="card mini">
        <span className="thumb sm"><Truck size={22} /></span>
        <span className="grow"><b>{t('drop.dealer')}</b><small className="muted block">{t('drop.dealerSub')}</small></span>
        <span className="badge badge-ok"><MapPin size={11} /> {t('drop.arrived')}</span>
      </div>
      <p className="label">{t('drop.scale')}</p>
      <div className="scale-box">
        <Scale size={22} className="green" />
        <input
          className="scale-in"
          inputMode="decimal"
          value={String(dropoff.scaleKg)}
          onChange={(e) => {
            const v = Number(e.target.value.replace(/[^\d.]/g, ''))
            setScaleKg(Number.isFinite(v) ? v : 0)
          }}
          aria-label={t('drop.scale')}
        />
        <b>kg</b>
        <small className="muted">{t('drop.est', { kg: est })}</small>
      </div>
      <div className="row between">
        <button type="button" className={`chip${receipt ? ' active' : ''}`} onClick={() => setReceipt(!receipt)}><Receipt size={14} /> {t('drop.receipt')}</button>
        <small className="muted">{t('common.optional')}</small>
      </div>
      <div className="row between"><p className="label">{t('drop.split', { n: routeStops.length })}</p><small className="muted">{t('drop.estFinal')}</small></div>
      <ul className="split">
        {finals.map(({ r, final }) => (
          <li key={r.post.id}>
            <span className="thumb xs"><MaterialIcon material={r.post.material} size={14} /></span>
            <span className="grow">{postTitle(r.post, t)}</span>
            <small className="muted">{r.kg} →</small> <b className="green">{final.toFixed(2)} kg</b>
          </li>
        ))}
      </ul>
      <p className="muted small">{t('drop.splitNote')}</p>
      <div className="banner-mint big">
        <Check size={20} />
        <span><b>{t('drop.banner', { co2 })}</b><small className="block">{t('drop.bannerSub')}</small></span>
      </div>
    </Screen>
  )
}

