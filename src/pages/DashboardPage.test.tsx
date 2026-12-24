import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Page, Reimbursement, Role } from '../api/types'
import { DashboardPage } from './DashboardPage'

// The dashboard only needs "who is logged in", so give it a fixed user instead of a real login.
// Each test picks the role.
let role: Role = 'EMPLOYEE'
vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({
    credentials: { username: 'erin', password: 'pw' },
    user: { id: 3, username: 'erin', email: 'erin@example.test', role },
    logout: vi.fn(),
  }),
}))

beforeEach(() => {
  role = 'EMPLOYEE'
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function pageOf(content: Reimbursement[], page = 0, totalElements = content.length, size = 10): Page<Reimbursement> {
  return { content, page, size, totalElements, totalPages: Math.max(1, Math.ceil(totalElements / size)) }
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

const existing: Reimbursement = {
  id: 1,
  userId: 3,
  username: 'erin',
  amount: 250,
  description: 'AWS course',
  status: 'PENDING',
  createdAt: '2026-12-22T10:00:00Z',
}

describe('DashboardPage', () => {
  it('lists my requests from the API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(pageOf([existing])))
    vi.stubGlobal('fetch', fetchMock)
    renderPage()

    expect(screen.getByRole('heading', { name: 'My requests' })).toBeInTheDocument()
    const row = (await screen.findByText('AWS course')).closest('tr')!
    expect(within(row).getByText('$250.00')).toBeInTheDocument()
    expect(within(row).getByText('PENDING')).toBeInTheDocument()
    expect(fetchMock.mock.calls[0][0]).toContain('/reimbursements?page=0&size=10')
  })

  it('submits only amount and description, then reloads the list', async () => {
    const created: Reimbursement = { ...existing, id: 2, amount: 99.5, description: 'Book' }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(pageOf([existing]))) // first load
      .mockResolvedValueOnce(json(created, 201)) // POST
      .mockResolvedValueOnce(json(pageOf([created, existing]))) // reload after the POST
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

  it("shows the API's field messages when the server rejects the form", async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(json(pageOf([])))
        .mockResolvedValueOnce(
          json({ title: 'Validation failed', status: 400, errors: { amount: 'numeric value out of bounds' } }, 400),
        ),
    )
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('No requests yet.')
    await user.type(screen.getByLabelText('Amount (USD)'), '10')
    await user.type(screen.getByLabelText('Description'), 'Course')
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('amount: numeric value out of bounds')
  })

  it('manager sees everyone, with an Employee column and no create form', async () => {
    role = 'MANAGER'
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(pageOf([existing]))))
    renderPage()

    expect(screen.getByRole('heading', { name: 'All requests' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'New request' })).not.toBeInTheDocument()
    const row = (await screen.findByText('AWS course')).closest('tr')!
    expect(within(row).getByText('erin')).toBeInTheDocument()
  })

  it('pages through results', async () => {
    const second: Reimbursement = { ...existing, id: 11, description: 'Older item' }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(pageOf([existing], 0, 11)))
      .mockResolvedValueOnce(json(pageOf([second], 1, 11)))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByText('Page 1 of 2 (11 total)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(await screen.findByText('Older item')).toBeInTheDocument()
    expect(screen.getByText('Page 2 of 2 (11 total)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    expect(fetchMock.mock.calls[1][0]).toContain('page=1&size=10')
  })
})
