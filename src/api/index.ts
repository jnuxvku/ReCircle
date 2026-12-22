import { httpApi } from './http'
import { localApi } from './local'
import type { Api } from './types'

export * from './types'

/**
 * Set VITE_API_URL (for example in .env.local) to use ReCircle_BE.
 * Without it, the app runs on sample data in the browser.
 */
const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

export const api: Api = BASE ? httpApi(BASE) : localApi()
