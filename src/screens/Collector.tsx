import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Calendar, Check, ChevronRight, Gift, Heart, LocateFixed, MapPin, Minus, Navigation, Plus, Receipt, Scale, Search, SlidersHorizontal, Truck, X } from 'lucide-react'
import { Btn, CatBadge, Chip, MapCanvas, MaterialIcon, Screen, Toast, dotHtml, pinHtml, useToast } from '../components'
import { LiveMap, toLatLng, type LatLng, type MapMarker } from '../LiveMap'
import { PhotoPicker } from '../PhotoPicker'
import { PlaceList, usePlaces } from '../places'
import { addDays, cleanDecimal, fromMinutes, plain, splitByEstimate, toMinutes, today, weekday } from '../logic'
import { useI18n } from '../i18n'
import { useData, useStore } from '../store'
import { agoText, dayText, distText, postDesc, postTitle } from '../helpers'
import { api, type Place, type Route } from '../api'
import { DEALER, DROPOFFS, ROUTE_START, WINDOWS, co2Of, round1, type Sorted } from '../data'
import type { Key } from '../i18n/en'

/* 07 Map · Find pickups (+ drop-off layer) */
export function MapScreen() {
  const { t } = useI18n()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const dropMode = params.get('dropoff') === '1'
  const { selected, setSelected, act, busy, me, locate } = useStore()
  const { text: note, show } = useToast()
  const [q, setQ] = useState('')
  const [place, setPlace] = useState<Place | null>(null)
  const [center, setCenter] = useState<LatLng | null>(null)
  const [located, setLocated] = useState(0)
  useEffect(() => {
    if (located) setCenter([me.lat, me.lng])
  }, [located, me])
  const found = usePlaces(place ? '' : q)
  const { feed } = useData()
  const [filter, setFilter] = useState<'all' | 'recyclable' | 'food' | 'other' | '2kg' | 'now' | 'near'>('all')
  const [moreFilters, setMoreFilters] = useState(false)
  const [focus, setFocus] = useState<string>('p2')
  const needle = place ? '' : plain(q.trim())
  const matches = (p: (typeof feed)[number]) => plain(`${postTitle(p, t)} ${p.area}`).includes(needle)
  // text that matches no post is a place search: keep the pins while the places load
  const byText = needle !== '' && feed.some(matches)
  const shown = feed.filter((p) => !byText || matches(p)).filter((p) => (filter === 'all' ? true : filter === 'recyclable' || filter === 'food' || filter === 'other' ? p.cat === filter : filter === '2kg' ? p.kg >= 2 : filter === 'near' ? p.distM <= 1000 : p.status === 'posted'))
  const chosen = feed.filter((p) => selected.includes(p.id) && p.status === 'posted')
  const kg = round1(chosen.reduce((s, p) => s + p.kg, 0))
  const km = round1(chosen.length * 0.8)
  const focused = feed.find((p) => p.id === focus)
  const planRoute = async () => {
    const ok = await act('collector', async () => {
      // new stops go after the ones already planned for today, 15 minutes apart
      const planned = (await api.pickups('collector')).filter((p) => p.date === today())
      const last = Math.max(17 * 60 + 15, ...planned.map((p) => toMinutes(p.time)))
      const from = planned.length ? toLatLng(planned[planned.length - 1].post) : toLatLng(ROUTE_START)
      // without the map service, keep the order the pins were tapped in
      const best = await api.route([from, ...chosen.map(toLatLng), toLatLng(DEALER)], true).catch(() => null)
      const ordered = best ? best.order.slice(1, -1).map((i) => chosen[i - 1]) : chosen
      for (const [i, p] of ordered.entries()) {
        await api.reserve('collector', p.id, { date: today(), time: fromMinutes(Math.min(last + 15 * (i + 1), 23 * 60 + 45)) })
      }
    })
    setSelected([])
    if (ok) nav('/route')
  }
  const markers: MapMarker[] = dropMode
    ? [
        ...DROPOFFS.map((d) => ({ id: d.id, at: toLatLng(d), html: dotHtml('dropoff'), label: t(d.nameKey) })),
        { id: 'me', at: toLatLng(me), html: dotHtml('me') },
      ]
    : [
        ...shown.map((p) => ({
          id: p.id,
          at: toLatLng(p),
          html: pinHtml(p, chosen.includes(p)),
          label: postTitle(p, t),
          onClick: () => {
            setFocus(p.id)
            if (p.status === 'posted' && p.owner === 'other') setSelected(selected.includes(p.id) ? selected.filter((x) => x !== p.id) : [...selected, p.id])
          },
        })),
        { id: 'me', at: toLatLng(me), html: dotHtml('me') },
      ]
  return (
    <Screen className="mapscreen" footer={undefined}>
      <div className="map-top">
        <div className="searchbar"><Search size={18} /><input value={q} placeholder={t('map.search')} aria-label={t('map.search')} onChange={(e) => { setQ(e.target.value); setPlace(null) }} />{q && <button type="button" className="icon-btn bare" aria-label={t('common.close')} onClick={() => { setQ(''); setPlace(null); setCenter(null) }}><X size={18} /></button>}<button type="button" className={`icon-btn bare${moreFilters ? ' on' : ''}`} aria-pressed={moreFilters} aria-label="Filters" onClick={() => setMoreFilters((v) => !v)}><SlidersHorizontal size={18} /></button></div>
        {!place && q.trim().length > 1 && <PlaceList found={found} onPick={(p) => { setPlace(p); setQ(p.name); setCenter(toLatLng(p)) }} />}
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
        <LiveMap markers={place ? [...markers, { id: 'place', at: toLatLng(place), html: dotHtml('dropoff'), label: place.name }] : markers} fit={center ? [center] : undefined} />
        <button
          type="button"
          className="locate"
          aria-label={t('loc.find')}
          onClick={() => void locate().then((problem) => (problem ? show(t(problem)) : setLocated((n) => n + 1)))}
        >
          <LocateFixed size={20} />
        </button>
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
                    <small className="muted">{focused.area} · {distText(focused.distM)} · {agoText(focused, t)}</small>
                    <span className="row gap"><CatBadge cat={focused.cat} /><small className="muted">≈ {focused.kg} kg</small></span>
                    <span className="row between"><b className="green">{focused.status === 'reserved' ? t('home.reserved') : t('common.free')}</b><span className="muted heart"><Heart size={14} fill={focused.saved ? 'currentColor' : 'none'} /> {focused.saves}</span></span>
                  </span>
                </button>
              )}
              {chosen.length > 0 ? (
                <div className="sel-bar">
                  <span><b>{t('map.selected', { n: chosen.length })}</b><small>{t('map.summary', { kg, km })}</small></span>
                  <button
                    type="button"
                    className="btn btn-primary sm"
                    disabled={busy}
                    onClick={() => void planRoute()}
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
      <Toast text={note} />
    </Screen>
  )
}

/* 08 Post detail */
export function PostDetail() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { id } = useParams()
  const { getPost, toggleFav } = useStore()
  const p = getPost(id ?? '')
  const fav = p?.saved ?? false
  const [shot, setShot] = useState(0)
  if (!p) return <Screen back title="">—</Screen>
  const co2 = round1(co2Of(p.material, p.kg))
  const reserved = p.status !== 'posted'
  return (
    <Screen
      tabs={false}
      back
      title=""
      right={<button type="button" className={`icon-btn${fav ? ' fav' : ''}`} onClick={() => p && toggleFav(p)} aria-label="Save" aria-pressed={fav}><Heart size={20} fill={fav ? 'currentColor' : 'none'} /></button>}
      className="detail"
      footer={
        <div className="detail-foot">
          <span><b className="green big">{t('common.free')}</b><small className="muted block">{t('detail.saves', { x: co2 })}</small></span>
          {p.owner === 'me' ? (
            <Btn variant="ghost" onClick={() => nav('/pickups')}>{t('detail.mine')}</Btn>
          ) : (
            <Btn onClick={() => nav(`/reserve/${p.id}`)} disabled={reserved}>{reserved ? t('home.reserved') : t('detail.reserve')}</Btn>
          )}
        </div>
      }
    >
      <div className="cols">
        <div className="col">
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
        </div>
        <div className="col">
          <div className="giver">
            <span className="avatar">{p.giver.split(' ').map((w) => w[0]).join('')}</span>
            <span><b>{p.giver}</b><small className="muted block">{p.address ?? p.area}, Da Nang</small></span>
            <span className="giver-r"><small className="green">{t('post.shares', { n: p.giverShares })}</small><small className="muted block">{t('post.trusted')}</small></span>
          </div>
          <h2 className="res-title">{postTitle(p, t)}</h2>
          <div className="row gap"><CatBadge cat={p.cat} /><small className="muted">{agoText(p, t)} · {t('post.saved', { n: p.saves })}</small></div>
          <p className="desc">{postDesc(p, t)}</p>
          <dl className="facts">
            <div><dt>{t('detail.qty')}</dt><dd>{p.qty} {t('write.pcs')} · ≈ {p.kg} kg</dd></div>
            <div><dt>{t('detail.window')}</dt><dd>{t(WINDOWS[p.windowIdx].key)}</dd></div>
            <div><dt>{t('detail.type')}</dt><dd>{t(p.door ? 'detail.leftDoor' : 'detail.hand')}</dd></div>
            <div><dt>{t('detail.distance')}</dt><dd>{t('detail.fromYou', { d: distText(p.distM) })}</dd></div>
          </dl>
          <p className="label">{t('detail.approx')}</p>
          <MapCanvas className="mini-map">
            <LiveMap interactive={false} fit={[toLatLng(p)]} zoom={15} circle={{ center: toLatLng(p), radius: 150 }} />
          </MapCanvas>
        </div>
      </div>
    </Screen>
  )
}

/* 09 Reserve pickup */
export function Reserve() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { id } = useParams()
  const { getPost, act, busy } = useStore()
  const p = getPost(id ?? '')
  const [dayIdx, setDayIdx] = useState(0)
  const win = WINDOWS[p?.windowIdx ?? 0]
  const [slot, setSlot] = useState(win.slots[2])
  const [msg, setMsg] = useState('')
  if (!p) return <Screen back title="">—</Screen>
  const dayKeys = ['day.sun', 'day.mon', 'day.tue', 'day.wed', 'day.thu', 'day.fri', 'day.sat'] as const
  const days = [0, 1, 2, 3].map((i) => {
    const day = addDays(today(), i)
    return { i, day, date: Number(day.slice(8)), key: dayKeys[weekday(day)] as Key }
  })
  return (
    <Screen
      tabs={false}
      back
      title={t('reserve.title')}
      footer={
        <Btn
          disabled={busy || p.status !== 'posted' || p.owner === 'me'}
          onClick={async () => {
            const body = { date: days[dayIdx].day, time: slot, message: msg.trim() || undefined }
            nav((await act('collector', () => api.reserve('collector', p.id, body))) ? '/pickups' : '/home')
          }}
        >
          {t('reserve.confirm')}
        </Btn>
      }
    >
      <div className="cols">
        <div className="col">
          <div className="card mini">
            <span className="thumb sm"><MaterialIcon material={p.material} size={22} /></span>
            <span><b>{postTitle(p, t)}</b><span className="row gap"><CatBadge cat={p.cat} /><small className="muted">{p.area} · {distText(p.distM)}</small></span></span>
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
          <div className="row between"><p className="label">{t('reserve.time')}</p><small className="muted">{t('reserve.window', { w: win.hours })}</small></div>
          <div className="slots">
            {win.slots.map((s, i) => (
              <button key={s} type="button" disabled={i === 0 && dayIdx === 0 && p.windowIdx === 0} className={`slot${slot === s ? ' on' : ''}`} onClick={() => setSlot(s)}>{s}</button>
            ))}
          </div>
        </div>
        <div className="col">
          <label className="field">
            <span>{t('reserve.msg')}</span>
            <input value={msg} maxLength={500} placeholder={t('reserve.msgPh')} onChange={(e) => setMsg(e.target.value)} />
          </label>
          <div className="banner-mint big">
            <Gift size={22} />
            <span><b>{t('reserve.points')}</b><small className="block">{t('reserve.pointsSub')}</small></span>
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* 10 Optimized route */
export function RouteScreen() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { routeStops, routeKm, routeMin } = useStore()
  const [road, setRoad] = useState<{ key: string; route: Route; optimized: boolean } | null>(null)
  const totalKg = round1(routeStops.reduce((s, r) => s + r.kg, 0))
  const totalCo2 = round1(routeStops.reduce((s, r) => s + co2Of(r.post.material, r.kg), 0))
  const next = routeStops.find((r) => !r.done)
  const start = toLatLng(ROUTE_START)
  const end = toLatLng(DEALER)
  const points = [start, ...routeStops.map((r) => toLatLng(r.post)), end]
  const key = JSON.stringify(points)
  useEffect(() => {
    const at = JSON.parse(key) as LatLng[]
    if (at.length < 3) return
    let current = true
    // the stops have agreed times, so they stay in time order even when another order is shorter
    const load = async () => {
      const best = await api.route(at, true)
      const optimized = best.order.every((x, i) => x === i)
      const route = optimized ? best : await api.route(at, false)
      if (current) setRoad({ key, route, optimized })
    }
    load().catch(() => {}) // straight lines and the rough estimate stay on screen
    return () => {
      current = false
    }
  }, [key])
  const now = road?.key === key ? road : null
  const routeLine = now?.route.line ?? points
  const routeMarkers: MapMarker[] = [
    { id: 'start', at: start, html: dotHtml('start') },
    ...routeStops.map((r, i) => ({ id: r.post.id, at: toLatLng(r.post), html: dotHtml('stop', i + 1) })),
    { id: 'end', at: end, html: dotHtml('end') },
  ]
  return (
    <Screen back title="" tabs={false} topnav className="routescreen" footer={undefined}>
      <div className="route-grid">
        <MapCanvas className="route-map">
          <LiveMap markers={routeMarkers} line={routeLine} fit={points} />
        </MapCanvas>
        <section className="route-sheet">
          <span className="grab" />
          <div className="row between">
            <h2>{t('route.title')}</h2>
            {routeStops.length > 0 && <span className="badge-opt">{t(!now ? 'route.estimate' : now.optimized ? 'route.optimized' : 'route.byTime')}</span>}
          </div>
          <small className="muted">{t('route.summary', { n: routeStops.length, km: now?.route.km ?? routeKm, min: now?.route.min ?? routeMin })}</small>
          {routeStops.length === 0 && <p className="muted">{t('route.empty')}</p>}
          <ol className="stops">
            {routeStops.map((r, i) => (
              <li key={r.post.id}>
                <span className="num">{r.done ? <Check size={12} /> : i + 1}</span>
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
          <Btn disabled={!routeStops.length} onClick={() => nav(next ? `/pickup/${next.post.id}/complete` : '/dropoff')}><Navigation size={16} /> {t('route.start')}</Btn>
        </section>
      </div>
    </Screen>
  )
}

/* 14 Pickups tab · Collector */
export function CollectorPickups() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { pickups } = useData()
  const [tab, setTab] = useState<'today' | 'up' | 'done'>('today')
  const open = pickups.filter((p) => p.status !== 'completed')
  const lists = {
    today: open.filter((p) => p.date <= today()),
    up: open.filter((p) => p.date > today()),
    done: pickups.filter((p) => p.status === 'completed').reverse(),
  }
  const items = lists.today.filter((p) => p.status === 'confirmed')
  const kg = round1(items.reduce((s, x) => s + x.post.kg, 0))
  const first = items[0]?.time ?? '--:--'
  const list = lists[tab]
  return (
    <Screen title={t('pickups.title')} right={<button type="button" className="icon-btn" aria-label="Calendar"><Calendar size={20} /></button>} className="pickups">
      <div className="seg">
        <button type="button" className={tab === 'today' ? 'on' : ''} onClick={() => setTab('today')}>{t('pickups.today', { n: lists.today.length })}</button>
        <button type="button" className={tab === 'up' ? 'on' : ''} onClick={() => setTab('up')}>{t('pickups.upcoming', { n: lists.up.length })}</button>
        <button type="button" className={tab === 'done' ? 'on' : ''} onClick={() => setTab('done')}>{t('pickups.done')}</button>
      </div>
      {items.length > 0 && tab === 'today' && (
        <div className="dark-banner">
          <span><b>{t('pickups.banner', { n: items.length })}</b><small>{t('pickups.bannerSub', { kg, km: round1(items.length * 1.35), t: first })}</small></span>
          <button type="button" className="btn btn-primary sm" onClick={() => nav('/route')}>{t('pickups.viewRoute')}</button>
        </div>
      )}
      <div className="list cards">
        {list.length === 0 && <p className="muted center pad">{t('pickups.empty')}</p>}
        {list.map((x) => (
          <button key={x.postId} type="button" className="pk-row" onClick={() => nav(x.status === 'completed' ? `/picked-up/${x.postId}` : tab === 'today' && x.status === 'confirmed' ? `/pickup/${x.postId}/complete` : `/post/${x.postId}`)}>
            <span className="pk-time"><b>{x.time}</b><small className="muted">{dayText(x.date, t)}</small></span>
            <span className="pk-main">
              <b>{postTitle(x.post, t)}</b>
              <small className="muted">{x.post.address ?? x.post.area} · {distText(x.post.distM)} · {x.post.door ? t('pickups.door') : t('pickups.hand')}</small>
              <span className="row gap"><CatBadge cat={x.post.cat} /><span className={`badge ${x.status === 'waiting' ? 'badge-wait' : 'badge-ok'}`}>{x.status === 'waiting' ? t('pickups.waiting') : <><Check size={11} /> {t(x.status === 'completed' ? 'pickups.done' : 'pickups.confirmed')}</>}</span></span>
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
  const { getPost, routeStops, act, busy } = useStore()
  const p = getPost(id ?? '')
  const idx = Math.max(0, routeStops.findIndex((r) => r.post.id === id))
  const [kg, setKg] = useState<number>(p?.kg ?? 0.4)
  const [scale, setScale] = useState(false)
  const [sorted, setSorted] = useState<Sorted>('yes')
  const [photos, setPhotos] = useState<string[]>([])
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
            disabled={busy || p.pickup?.status !== 'confirmed'}
            onClick={async () => {
              if (await act('collector', () => api.completePickup('collector', p.id, { kg, scaleUsed: scale, sorted, photos }))) nav(`/picked-up/${p.id}`, { replace: true })
            }}
          >
            {t('complete.submit')}
          </Btn>
          <Btn variant="text" onClick={() => show(t('complete.reported'))}>{t('complete.report')}</Btn>
        </>
      }
    >
      <div className="cols">
        <div className="col">
          <div className="card mini">
            <span className="thumb sm"><MaterialIcon material={p.material} size={22} /></span>
            <span><b>{postTitle(p, t)}</b><small className="muted block">{p.giver} · {p.address ?? p.area}</small></span>
          </div>
          <p className="label">{t('complete.photo')}</p>
          <PhotoPicker photos={photos} onChange={setPhotos} />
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
        </div>
        <div className="col">
          <p className="label">{t('complete.sorted')}</p>
          <div className="seg">
            {(['yes', 'partly', 'no'] as Sorted[]).map((s) => (
              <button key={s} type="button" className={sorted === s ? 'on' : ''} onClick={() => setSorted(s)}>{t(`complete.${s}` as Key)}</button>
            ))}
          </div>
          <p className="banner-mint"><Gift size={14} /> {t('complete.points', { co2: round1(co2Of(p.material, kg)) })}</p>
        </div>
      </div>
      <Toast text={text} />
    </Screen>
  )
}

/* 20 Drop-off at scrap dealer · Collector */
export function DropOff() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { act, busy } = useStore()
  const { pickups } = useData()
  const loads = pickups.filter((p) => p.status === 'completed' && p.finalKg === undefined).map((p) => ({ post: p.post, kg: p.kg ?? p.post.kg }))
  const [receipt, setReceipt] = useState<string[]>([])
  const est = round1(loads.reduce((s, r) => s + r.kg, 0))
  // text, not a number, so that "10." can be typed on the way to 10.5
  const [scaleText, setScaleText] = useState(String(round1(est * 1.07)))
  const scaleKg = Number(scaleText) || 0
  const split = splitByEstimate(scaleKg, loads)
  const finals = loads.map((r, i) => ({ r, final: split[i].finalKg }))
  const co2 = round1(finals.reduce((s, f) => s + co2Of(f.r.post.material, f.final), 0))
  return (
    <Screen
      tabs={false}
      back
      title={t('drop.title')}
      footer={
        <Btn
          disabled={busy || !loads.length || scaleKg < 0.01}
          onClick={async () => {
            if (await act('collector', () => api.dropoff('collector', { scaleKg, postIds: loads.map((r) => r.post.id), receipt: receipt[0] }))) nav('/impact', { replace: true })
          }}
        >
          {t('drop.confirm')}
        </Btn>
      }
    >
      <div className="cols">
        <div className="col">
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
              value={scaleText}
              onChange={(e) => setScaleText(cleanDecimal(e.target.value))}
              aria-label={t('drop.scale')}
            />
            <b>kg</b>
            <small className="muted">{t('drop.est', { kg: est })}</small>
          </div>
          <div className="row between">
            <p className="label"><Receipt size={14} /> {t('drop.receipt')}</p>
            <small className="muted">{t('common.optional')}</small>
          </div>
          <PhotoPicker photos={receipt} onChange={setReceipt} max={1} maxSide={1280} />
        </div>
        <div className="col">
          <div className="row between"><p className="label">{t('drop.split', { n: loads.length })}</p><small className="muted">{t('drop.estFinal')}</small></div>
          {loads.length === 0 && <p className="muted">{t('drop.noStops')}</p>}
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
        </div>
      </div>
    </Screen>
  )
}

