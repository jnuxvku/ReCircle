import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App'
import { ApiError, api } from '../api'

vi.mock('../LiveMap', async (orig) => ({ ...(await orig<typeof import('../LiveMap')>()), LiveMap: () => null }))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('waits for a sleeping server, then shows the feed without a tap', async () => {
  vi.spyOn(api, 'feed').mockRejectedValueOnce(new ApiError('NETWORK'))
  window.location.hash = '#/home'
  render(<App />)
  expect(await screen.findByText(/Waking up the server/)).toBeTruthy()
  expect((await screen.findAllByText('12 PET bottles, rinsed', {}, { timeout: 6000 })).length).toBeGreaterThan(0)
}, 10_000)

it('shows the retry button for other errors', async () => {
  vi.spyOn(api, 'feed').mockRejectedValue(new ApiError('INVALID_REQUEST'))
  window.location.hash = '#/home'
  render(<App />)
  expect(await screen.findByText('Try again')).toBeTruthy()
})
