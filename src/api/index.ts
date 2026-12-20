import type { Key } from '../i18n/en'
import type { Cat, Material } from '../data'

/**
 * Where the app talks to the backend.
 * Set VITE_API_URL (for example in .env.local) to call a real server.
 * Without it, the functions return sample data so the demo works on its own.
 * Endpoint shapes are described in docs/API.md.
 */
const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

export type ClassifyHint = 'ok' | 'unsure' | 'rejected'

export type ClassifyResult =
  | { status: 'ok'; cat: Cat; material: Material; kg: number; confidence: number; itemKey: Key }
  | { status: 'unsure'; confidence: number }
  | { status: 'rejected'; reason: 'hazard' | 'not-recyclable' }

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** POST /classify. `photo` is a data URL, or null when the camera shutter is used in the demo. */
export async function classifyPhoto(photo: string | null, hint: ClassifyHint = 'ok'): Promise<ClassifyResult> {
  if (BASE) {
    const res = await fetch(`${BASE}/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: photo }),
    })
    if (!res.ok) throw new Error(`classify failed: ${res.status}`)
    return (await res.json()) as ClassifyResult
  }
  await wait(700)
  if (hint === 'unsure') return { status: 'unsure', confidence: 52 }
  if (hint === 'rejected') return { status: 'rejected', reason: 'hazard' }
  return { status: 'ok', cat: 'recyclable', material: 'pet', kg: 0.4, confidence: 94, itemKey: 'result.item' }
}
