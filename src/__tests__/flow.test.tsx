import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

// Leaflet needs a real layout engine; the map is covered by browser checks instead.
vi.mock('../LiveMap', async (orig) => ({ ...(await orig<typeof import('../LiveMap')>()), LiveMap: () => null }))

beforeEach(() => {
  localStorage.clear()
  window.location.hash = '#/'
})
afterEach(cleanup)

describe('app flow', () => {
  it('goes from the role picker straight to the home feed', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByText('Get started'))
    await waitFor(() => expect(window.location.hash).toBe('#/home'))
    expect((await screen.findAllByText('12 PET bottles, rinsed')).length).toBeGreaterThan(0)
  })

  it('toggles a favorite and keeps the count in sync', async () => {
        window.location.hash = '#/home'
    const user = userEvent.setup()
    render(<App />)
    const row = (await screen.findAllByText('12 PET bottles, rinsed'))[0].closest('.post-row') as HTMLElement
    const heart = within(row).getByRole('button', { name: 'Save' })
    expect(heart.textContent).toContain('4')
    await user.click(heart)
    expect(heart.textContent).toContain('5')
    expect(window.location.hash).toBe('#/home')
  })

  it('switches the interface language', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click((await screen.findAllByRole('button', { name: /language/i }))[0])
    await user.click(await screen.findByText('한국어'))
    expect(await screen.findByText('시작하기')).toBeTruthy()
  })
})
