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
  it('logs in with the demo code and reaches the home feed', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByText('Continue with phone number'))
    await user.type(await screen.findByPlaceholderText('905 123 456'), '905123456')
    await user.click(screen.getByText('Send code'))
    await user.type(await screen.findByLabelText('Verification code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))
    await waitFor(() => expect(window.location.hash).toBe('#/home'))
    expect((await screen.findAllByText('12 PET bottles, rinsed')).length).toBeGreaterThan(0)
  })

  it('rejects a wrong code', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByText('Continue with phone number'))
    await user.type(await screen.findByPlaceholderText('905 123 456'), '905123456')
    await user.click(screen.getByText('Send code'))
    await user.type(await screen.findByLabelText('Verification code'), '000000')
    await user.click(screen.getByRole('button', { name: 'Verify' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(window.location.hash).toBe('#/verify')
  })

  it('toggles a favorite and keeps the count in sync', async () => {
    localStorage.setItem('recircle.state.v1', JSON.stringify({ loggedIn: true, phone: '+84 905123456' }))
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
    expect(await screen.findByText(/휴대폰|전화번호/)).toBeTruthy()
  })
})
