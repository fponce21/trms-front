import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { LoginPage } from './LoginPage'

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/dashboard" element={<p>Dashboard page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

/** Replaces the browser's fetch with one that returns the given status and JSON body. */
function mockFetch(status: number, body: unknown = {}) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('LoginPage', () => {
  it('registers without sending a role, then switches to the Login tab with a message', async () => {
    const fetchMock = mockFetch(201, { id: 1, username: 'bob', email: 'bob@example.test', role: 'EMPLOYEE' })
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('tab', { name: 'Register' }))
    await user.type(screen.getByLabelText('Username'), 'bob')
    await user.type(screen.getByLabelText('Password'), 'Test-Only-123')
    await user.type(screen.getByLabelText('Email'), 'bob@example.test')
    await user.click(screen.getByRole('button', { name: 'Register' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Registration successful')
    expect(screen.getByRole('tab', { name: 'Login' })).toHaveAttribute('aria-selected', 'true')

    const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(sentBody).toEqual({ username: 'bob', password: 'Test-Only-123', email: 'bob@example.test' })
  })

  it('shows the API field messages when registration is invalid', async () => {
    mockFetch(400, {
      title: 'Validation failed',
      status: 400,
      detail: 'One or more fields are invalid.',
      errors: { email: 'must be a well-formed email address' },
    })
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('tab', { name: 'Register' }))
    await user.type(screen.getByLabelText('Username'), 'bob')
    await user.type(screen.getByLabelText('Password'), 'Test-Only-123')
    await user.type(screen.getByLabelText('Email'), 'bob@example.test')
    await user.click(screen.getByRole('button', { name: 'Register' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('email: must be a well-formed email address')
  })

  it('shows an error on wrong credentials and stays on the page', async () => {
    mockFetch(401)
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByLabelText('Username'), 'bob')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password')
    expect(screen.queryByText('Dashboard page')).not.toBeInTheDocument()
  })

  it('goes to the dashboard after a successful login, sending Basic auth', async () => {
    const fetchMock = mockFetch(200, { id: 1, username: 'bob', email: 'bob@example.test', role: 'EMPLOYEE' })
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByLabelText('Username'), 'bob')
    await user.type(screen.getByLabelText('Password'), 'Test-Only-123')
    await user.click(screen.getByRole('button', { name: 'Login' }))

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument()
    const headers: Headers = fetchMock.mock.calls[0][1].headers
    expect(headers.get('Authorization')).toBe('Basic ' + btoa('bob:Test-Only-123'))
  })
})
