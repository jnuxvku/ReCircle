import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Bell, Camera, Check, ChevronDown, Leaf, Recycle, Search, Truck, User, Home as HomeIcon } from 'lucide-react'
import { Btn, CatBadge, Chip, MaterialIcon, Screen, Toast, useToast } from '../components'
import { useI18n } from '../i18n'
import { useStore } from '../store'
import { agoText, postTitle } from '../helpers'
import { BASE_IMPACT, BY_MATERIAL, WEEKLY, co2Of, fmtTime, round1, timeParts, type Status } from '../data'
import type { Key } from '../i18n/en'

/* Notifications (built from the current demo state) */
export function Notifications() {
  const { t } = useI18n()
  const { posts, pickups, completed, impact } = useStore()
  const list: { id: string; icon: 'bell' | 'truck' | 'leaf'; text: string }[] = []
  if (impact.confirmed) list.push({ id: 'confirmed', icon: 'leaf', text: t('notif.confirmed', { co2: round1(impact.co2 - BASE_IMPACT.co2) }) })
  if (posts.some((p) => p.owner === 'me' && p.status === 'reserved')) list.push({ id: 'reserved', icon: 'bell', text: t('notif.reserved', { name: 'Minh Khoa', t: '18:00' }) })
  pickups
    .filter((p) => !completed[p.postId])
    .forEach((p) => list.push({ id: `pk${p.postId}`, icon: 'truck', text: t('notif.pickup', { t: p.time }) }))
  list.push({ id: 'tip', icon: 'bell', text: t('notif.tip') })
  list.push({ id: 'welcome', icon: 'leaf', text: t('notif.welcome') })
  return (
    <Screen back title={t('notif.title')}>
      <ul className="notif-list">
        {list.length === 0 && <li className="muted">{t('notif.empty')}</li>}
        {list.map((n) => (
          <li key={n.id}>
            <span className="thumb xs">{n.icon === 'truck' ? <Truck size={16} /> : n.icon === 'leaf' ? <Leaf size={16} /> : <Bell size={16} />}</span>
            <span className="grow">{n.text}</span>
          </li>
        ))}
      </ul>
    </Screen>
  )
}

/* 17 My shares · Status (resident) */
const STEPS: { key: Key; at: Status[] }[] = [
  { key: 'shares.posted', at: ['posted', 'reserved', 'pickedUp', 'recycled'] },
  { key: 'shares.reserved', at: ['reserved', 'pickedUp', 'recycled'] },
  { key: 'shares.pickedUp', at: ['pickedUp', 'recycled'] },
  { key: 'shares.recycled', at: ['recycled'] },
]

export function MyShares() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { posts, setStatus } = useStore()
  const [tab, setTab] = useState<'active' | 'done'>('active')
  const [timeIdx, setTimeIdx] = useState(0)
  const mine = posts.filter((p) => p.owner === 'me')
  const active = mine.filter((p) => p.status === 'posted' || p.status === 'reserved')
  const done = mine.filter((p) => !(p.status === 'posted' || p.status === 'reserved'))
  const times = ['18:00', '18:30', '19:00']
  const reservedOne = mine.find((p) => p.status === 'reserved')
  const list = tab === 'active' ? active : done
  return (
    <Screen
      title={t('shares.title')}
      right={<button type="button" className="icon-btn" aria-label="Notifications" onClick={() => nav('/notifications')}><Bell size={20} /></button>}
    >
      {reservedOne && (
        <div className="banner-mint big">
          <Bell size={16} />
          <span>{t('shares.notice', { name: 'Minh Khoa', t: times[timeIdx] })}</span>
        </div>
      )}
      <div className="seg">
        <button type="button" className={tab === 'active' ? 'on' : ''} onClick={() => setTab('active')}>{t('shares.active', { n: active.length })}</button>
        <button type="button" className={tab === 'done' ? 'on' : ''} onClick={() => setTab('done')}>{t('shares.done', { n: done.length })}</button>
      </div>
      <div className="stack">
        {list.length === 0 && <p className="muted center pad">{t('shares.empty')}</p>}
        {list.map((p) => (
          <article key={p.id} className="card share" onClick={() => (p.status === 'pickedUp' ? nav(`/picked-up/${p.id === 'm1' ? 'p1' : p.id}`) : undefined)}>
            <div className="row gap start">
              <span className="thumb sm"><MaterialIcon material={p.material} size={22} /></span>
              <span className="grow">
                <b>{postTitle(p, t)}</b>
                <span className="row gap"><CatBadge cat={p.cat} /><small className="muted">{t('shares.posted2', { t: agoText(p, t) })}</small></span>
              </span>
            </div>
            {p.status !== 'cancelled' ? (
              <ol className="progress">
                {STEPS.map((s, i) => {
                  const on = s.at.includes(p.status)
                  const cur = on && !(STEPS[i + 1]?.at.includes(p.status))
                  return (
                    <li key={s.key} className={`${on ? 'on' : ''}${cur ? ' cur' : ''}`}>
                      <i>{on && !cur && <Check size={10} />}</i>
                      <small>{t(s.key)}</small>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <small className="muted">{t('shares.cancelled')}</small>
            )}
            {p.status === 'reserved' && (
              <>
                <div className="collector">
                  <span className="avatar">MK</span>
                  <span><b>Minh Khoa</b><small className="muted block">{t('shares.collectorMeta', { t: times[timeIdx], n: 120, p: 98 })}</small></span>
                </div>
                <div className="grid2">
                  <button type="button" className="btn btn-ghost sm" onClick={(e) => { e.stopPropagation(); setTimeIdx((timeIdx + 1) % times.length) }}>{t('shares.changeTime')}</button>
                  <button type="button" className="btn btn-outline sm" onClick={(e) => { e.stopPropagation(); setStatus(p.id, 'cancelled') }}>{t('shares.cancel')}</button>
                </div>
              </>
            )}
            {p.status === 'posted' && (
              <>
                <p className="badge badge-wait wide-b">{t('shares.waitingCollector')}</p>
                <small className="muted">{t('shares.savedBy', { n: 2 })}</small>
              </>
            )}
          </article>
        ))}
      </div>
    </Screen>
  )
}

/* 16 Picked up · Resident */
export function PickedUp() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { id } = useParams()
  const { getPost, completed, routeStops } = useStore()
  const p = getPost(id ?? '')
  const [thanks, setThanks] = useState<string | null>(null)
  if (!p) return <Screen close title="">—</Screen>
  const stop = routeStops.find((r) => r.post.id === p.id)
  const kg = completed[p.id]?.kg ?? p.kg
  const when = fmtTime(timeParts(stop?.time ?? '17:30') + 4)
  const co2 = round1(co2Of(p.material, kg))
  const idx = routeStops.findIndex((r) => r.post.id === p.id)
  const next = routeStops[idx + 1]
  return (
    <Screen
      tabs={false}
      close="/home"
      title=""
      className="pickedup"
      footer={
        <>
          <Btn onClick={() => nav(next ? `/pickup/${next.post.id}/complete` : '/dropoff')}>{t('common.done')}</Btn>
          <Btn variant="text" onClick={() => nav('/snap')}>{t('picked.another')}</Btn>
        </>
      }
    >
      <p className="preview-tag">{t('picked.preview')}</p>
      <div className="big-check"><Check size={40} /></div>
      <h2 className="center">{t('picked.title')}</h2>
      <p className="center muted">{t('picked.body', { name: 'Minh Khoa', item: postTitle(p, t), t: when })}</p>
      <div className="grid2">
        <div className="stat center"><b className="green big">{kg} kg</b><small className="muted">{t('picked.recycled')}</small></div>
        <div className="stat center"><b className="green big">{co2} kg</b><small className="muted">{t('picked.co2')}</small></div>
      </div>
      <p className="muted center small">{t('picked.note')}</p>
      <div className="card">
        <b>{t('picked.goes')}</b>
        <div className="timeline">
          <div><span className="ic on"><HomeIcon size={14} /></span><span><b>{t('picked.s1')}</b><small className="muted block">{t('picked.s1s', { t: when })}</small></span></div>
          <div><span className="ic on"><Truck size={14} /></span><span><b>Minh Khoa</b><small className="muted block">{t('picked.s2s')}</small></span></div>
          <div><span className="ic"><Recycle size={14} /></span><span><b>{t('picked.s3')}</b><small className="muted block">{t('picked.s3s')}</small></span></div>
        </div>
      </div>
      <p className="label">{t('picked.thanks', { name: 'Minh Khoa' })}</p>
      <div className="chips">
        {(['picked.onTime', 'picked.friendly', 'picked.careful'] as const).map((k) => (
          <Chip key={k} active={thanks === k} onClick={() => setThanks(k)}>{t(k)}</Chip>
        ))}
      </div>
    </Screen>
  )
}

/* 11 My impact · Carbon */
export function Impact() {
  const { t } = useI18n()
  const nav = useNavigate()
  const { impact, role, setRole, routeStops, dropoff, resetDemo } = useStore()
  const weekly = [...WEEKLY]
  if (impact.confirmed) weekly[weekly.length - 1] = round1(weekly[weekly.length - 1] + dropoff.scaleKg)
  const maxW = Math.max(...weekly)
  const mats = BY_MATERIAL.map((m) => ({ ...m }))
  if (impact.confirmed) {
    const map: Record<string, number> = { pet: 1, cardboard: 0, paper: 2, alu: 3 }
    const estSum = routeStops.reduce((s, r) => s + r.kg, 0) || 1
    routeStops.forEach((r) => {
      const i = map[r.post.material]
      if (i !== undefined) mats[i].kg = round1(mats[i].kg + (dropoff.scaleKg * r.kg) / estSum)
    })
  }
  const maxM = Math.max(...mats.map((m) => m.kg))
  const items = impact.items
  return (
    <Screen
      title={t('impact.title')}
      right={<span className="pill-sel">{t('impact.period')} <ChevronDown size={14} /></span>}
      className="impact"
    >
      <section className="co2-card">
        <small><Leaf size={13} /> {t('impact.co2')}</small>
        <p className="co2-num">{impact.co2.toFixed(1)}<span> kg</span></p>
        <small>{t('impact.calc')}</small>
        <small className={`co2-state${impact.confirmed ? ' ok' : ''}`}>{impact.confirmed ? <><Check size={12} /> {t('impact.confNote')}</> : t('impact.estNote')}</small>
      </section>
      <div className="grid3">
        <div className="stat"><b>{items}</b><small className="muted">{t('impact.items')}</small></div>
        <div className="stat"><b>{impact.kg} kg</b><small className="muted">{t('impact.recycled')}</small></div>
        <div className="stat"><b>{impact.points}</b><small className="muted">{t('impact.points')}</small></div>
      </div>
      <div className="card">
        <div className="row between"><b>{t('impact.weekly')}</b><small className="muted">kg</small></div>
        <div className="bars" role="img" aria-label={t('impact.weekly')}>
          {weekly.map((v, i) => (
            <span key={i} className="bar-col">
              {i === weekly.length - 1 && <small className="green">{v}</small>}
              <i className={i === weekly.length - 1 ? 'cur' : ''} style={{ height: `${Math.max(10, (v / maxW) * 100)}%` }} />
              <small className="muted">W{i + 1}</small>
            </span>
          ))}
        </div>
      </div>
      <p className="label">{t('impact.byMaterial')}</p>
      <ul className="mats">
        {mats.map((m) => (
          <li key={m.key}>
            <div className="row between"><span>{t(m.key)}</span><b>{m.kg} kg</b></div>
            <div className="bar"><i style={{ width: `${(m.kg / maxM) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
      <div className="demo-tools">
        <div className="row between">
          <small className="muted">{t('role.switch')}</small>
          <div className="seg slim">
            <button type="button" className={role === 'resident' ? 'on' : ''} onClick={() => setRole('resident')}><User size={13} /> {t('role.resident')}</button>
            <button type="button" className={role === 'collector' ? 'on' : ''} onClick={() => setRole('collector')}><Truck size={13} /> {t('role.collector')}</button>
          </div>
        </div>
        <button type="button" className="link" onClick={() => nav('/admin')}>{t('impact.admin')}</button>
        <button type="button" className="link" onClick={resetDemo}>{t('common.resetDemo')}</button>
      </div>
    </Screen>
  )
}

/* 12 Admin · Review AI */
export function Admin() {
  const { t } = useI18n()
  const { text, show } = useToast()
  const [tab, setTab] = useState<'low' | 'user' | 'all'>('low')
  const [state, setState] = useState<Record<number, 'ok' | 'wrong' | 'saved'>>({})
  const [label, setLabel] = useState<Key>('cat.other')
  const handled = Object.keys(state).length
  const cards: { i: number; title: Key; pct: number; cat: 'recyclable' | 'other'; answered?: boolean; edit?: boolean; icon: 'pet' | 'paper' | 'cardboard' }[] = [
    { i: 1, title: 'admin.i1', pct: 52, cat: 'recyclable', answered: true, icon: 'pet' },
    { i: 2, title: 'admin.i2', pct: 64, cat: 'recyclable', edit: true, icon: 'paper' },
    { i: 3, title: 'admin.i3', pct: 71, cat: 'other', icon: 'cardboard' },
  ]
  const visible = cards.filter((c) => (tab === 'low' ? c.pct < 70 : tab === 'user' ? c.answered : true))
  return (
    <Screen back title={t('admin.title')} tabs={false}>
      <div className="grid3">
        <div className="stat"><b>{24 - handled}</b><small className="muted">{t('admin.pending')}</small></div>
        <div className="stat"><b className="green">87%</b><small className="muted">{t('admin.accuracy')}</small></div>
        <div className="stat"><b>{312 + handled}</b><small className="muted">{t('admin.reviewed')}</small></div>
      </div>
      <div className="seg">
        <button type="button" className={tab === 'low' ? 'on' : ''} onClick={() => setTab('low')}>{t('admin.tLow')}</button>
        <button type="button" className={tab === 'user' ? 'on' : ''} onClick={() => setTab('user')}>{t('admin.tUser')}</button>
        <button type="button" className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>{t('admin.tAll')}</button>
      </div>
      <div className="stack">
        {visible.map((c) => (
          <article key={c.i} className={`card rev${c.edit ? ' flag' : ''}`}>
            <div className="row gap start">
              <span className="thumb sm"><MaterialIcon material={c.icon} size={22} /></span>
              <span className="grow">
                <small className="muted">{t('admin.aiSays')}</small>
                <b className="block">{t(c.title)}</b>
                <span className="row gap"><CatBadge cat={c.cat} /><small className="warn">{t('admin.sure', { n: c.pct })}</small></span>
              </span>
            </div>
            {c.answered && <p className="answer"><User size={13} /> {t('admin.answered')}</p>}
            {c.edit ? (
              <div className="row gap">
                <select className="grow" value={label} onChange={(e) => setLabel(e.target.value as Key)} aria-label={t('admin.label', { x: '' })}>
                  <option value="cat.recyclable">{t('admin.label', { x: t('cat.recyclable') })}</option>
                  <option value="cat.food">{t('admin.label', { x: t('cat.food') })}</option>
                  <option value="cat.other">{t('admin.label', { x: t('cat.other') })}</option>
                </select>
                <Btn variant="primary" className="sm-btn" onClick={() => { setState({ ...state, [c.i]: 'saved' }); show(t('admin.saved')) }}>{t('common.save')}</Btn>
              </div>
            ) : (
              <div className="grid2">
                <button type="button" className={`btn btn-mint sm${state[c.i] === 'ok' ? ' on' : ''}`} onClick={() => { setState({ ...state, [c.i]: 'ok' }); show(t('admin.marked')) }}>{t('admin.correct')}</button>
                <button type="button" className={`btn btn-ghost sm${state[c.i] === 'wrong' ? ' on' : ''}`} onClick={() => setState({ ...state, [c.i]: 'wrong' })}>{t('admin.wrong')}</button>
              </div>
            )}
          </article>
        ))}
      </div>
      <Toast text={text} />
    </Screen>
  )
}

/* 19 Sorting guide · Search */
const COMMON: { cat: 'recyclable' | 'food' | 'other' | 'hazard'; name: Key; sub: Key; material: 'pet' | 'cardboard' | 'food' | 'paper' | 'alu' }[] = [
  { cat: 'recyclable', name: 'guide.i1', sub: 'guide.i1s', material: 'pet' },
  { cat: 'recyclable', name: 'guide.i2', sub: 'guide.i2s', material: 'cardboard' },
  { cat: 'food', name: 'guide.i3', sub: 'guide.i3s', material: 'food' },
  { cat: 'other', name: 'guide.i4', sub: 'guide.i4s', material: 'paper' },
  { cat: 'hazard', name: 'guide.i5', sub: 'guide.i5s', material: 'alu' },
]
export function Guide() {
  const { t } = useI18n()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const items = COMMON.filter((c) => !needle || `${t(c.name)} ${t(c.sub)}`.toLowerCase().includes(needle))
  const tile = (cls: string, label: Key, sub: Key) => (
    <div className={`g-tile ${cls}`}><b>{t(label)}</b><small>{t(sub)}</small></div>
  )
  return (
    <Screen back title={t('guide.title')} tabs={false} footer={<Btn onClick={() => nav('/map?dropoff=1')}>{t('guide.showMap')}</Btn>}>
      <div className="searchbar light"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('guide.search')} aria-label={t('guide.search')} /><button type="button" className="icon-btn bare" onClick={() => nav('/snap')} aria-label="Camera"><Camera size={18} /></button></div>
      <div className="grid3">
        {tile('rec', 'cat.recyclable', 'guide.recSub')}
        {tile('food', 'cat.food', 'guide.foodSub')}
        {tile('oth', 'cat.other', 'guide.otherSub')}
      </div>
      <p className="label">{t('guide.confusing')}</p>
      <div className="chips wrap">
        {(['guide.c1', 'guide.c2', 'guide.c3', 'guide.c4', 'guide.c5', 'guide.c6', 'guide.c7', 'guide.c8'] as const).map((k) => (
          <button key={k} type="button" className={`chip${q === t(k) ? ' active' : ''}`} onClick={() => setQ(q === t(k) ? '' : t(k))}>{t(k)}</button>
        ))}
      </div>
      <div className="row between"><p className="label">{t('guide.common')}</p><small className="muted">{t('guide.commonNote')}</small></div>
      <ul className="common">
        {items.length === 0 && <li className="muted">{t('guide.noResult')}</li>}
        {items.map((c) => (
          <li key={c.name}>
            <span className="thumb xs"><MaterialIcon material={c.material} size={16} /></span>
            <span className="grow"><b>{t(c.name)}</b><small className="muted block">{t(c.sub)}</small></span>
            <CatBadge cat={c.cat} />
          </li>
        ))}
      </ul>
      <div className="row between"><p className="label">{t('guide.dropoff')}</p><small className="muted">{t('common.sample')}</small></div>
      <ul className="common">
        {(['d1', 'd2'] as const).map((d) => (
          <li key={d}>
            <span className="thumb xs"><Search size={14} /></span>
            <span className="grow"><b>{t(`guide.${d}` as Key)}</b><small className="muted block">{t(`guide.${d}s` as Key)}</small></span>
          </li>
        ))}
      </ul>
    </Screen>
  )
}

