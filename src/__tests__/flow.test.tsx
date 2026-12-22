import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { api } from '../api'

// Leaflet needs a real layout engine; the map is covered by browser checks instead.
vi.mock('../LiveMap', async (orig) => ({ ...(await orig<typeof import('../LiveMap')>()), LiveMap: () => null }))

beforeEach(async () => {
  await api.reset()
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
    await waitFor(() => expect(heart.textContent).toContain('5'))
    expect(window.location.hash).toBe('#/home')
  })

  it('switches the interface language', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click((await screen.findAllByRole('button', { name: /language/i }))[0])
    await user.click(await screen.findByText('한국어'))
    expect(await screen.findByText('시작하기')).toBeTruthy()
  })

  it('shows the follow-up answer on the result screen, not the sample bottle', async () => {
    window.location.hash = '#/unsure'
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByText('Still has food or drink inside'))
    await user.click(screen.getByText('Confirm'))
    expect(await screen.findByRole('heading', { name: 'Leftover food or drink' })).toBeTruthy()
    expect(screen.queryByText('94%')).toBeNull()
  })

  it('keeps the decimal point in the scale weight', async () => {
    await api.completePickup('collector', 'p1', { kg: 3, scaleUsed: false, sorted: 'yes' })
    localStorage.setItem('recircle.role', 'collector')
    window.location.hash = '#/dropoff'
    const user = userEvent.setup()
    render(<App />)
    const input = (await screen.findByLabelText("1. Dealer's scale reading")) as HTMLInputElement
    expect(input.value).toBe('3.2') // follows the collector's 3 kg, not the first estimate
    await user.clear(input)
    await user.type(input, '10.5')
    expect(input.value).toBe('10.5')
  })

  it('reserves the chosen day', async () => {
    window.location.hash = '#/reserve/p2'
    const user = userEvent.setup()
    const { container } = render(<App />)
    await screen.findByText('Pick a day')
    await user.click(container.querySelectorAll('.day')[2])
    await user.click(screen.getByText('Confirm reservation'))
    expect(await screen.findByText('Upcoming · 1')).toBeTruthy()
  })
})
