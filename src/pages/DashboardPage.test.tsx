import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { Reimbursement } from '../api/types'
import { DashboardPage } from './DashboardPage'

// The dashboard only needs "who is logged in", so give it a fixed user instead of a real login.
vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({ credentials: { username: 'erin', password: 'pw' }, logout: vi.fn() }),
}))

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function renderPage() {
  // A fresh cache per test, with no retries, so failures show up right away.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const existing: Reimbursement = { id: 1, userId: 3, amount: 250, description: 'AWS course', status: 'PENDING' }

describe('DashboardPage', () => {
  it('lists requests from the API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json([existing])))
    renderPage()

    const row = (await screen.findByText('AWS course')).closest('tr')!
    expect(within(row).getByText('$250.00')).toBeInTheDocument()
    expect(within(row).getByText('PENDING')).toBeInTheDocument()
  })

  it('submits only amount and description, then reloads the list', async () => {
    const created: Reimbursement = { id: 2, userId: 3, amount: 99.5, description: 'Book', status: 'PENDING' }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json([existing])) // first load
      .mockResolvedValueOnce(json(created, 201)) // POST
      .mockResolvedValueOnce(json([existing, created])) // reload after the POST
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('AWS course')
    await user.type(screen.getByLabelText('Amount (USD)'), '99.5')
    await user.type(screen.getByLabelText('Description'), 'Book')
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText('Book')).toBeInTheDocument()
    const [, postOptions] = fetchMock.mock.calls[1]
    expect(postOptions.method).toBe('POST')
    expect(JSON.parse(postOptions.body)).toEqual({ amount: 99.5, description: 'Book' })
  })

  it('explains a 403 when a non-employee submits', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(json([])).mockResolvedValueOnce(json({ error: 'Forbidden' }, 403)),
    )
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('No requests yet.')
    await user.type(screen.getByLabelText('Amount (USD)'), '10')
    await user.type(screen.getByLabelText('Description'), 'Course')
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Only employees can submit requests')
  })
})
