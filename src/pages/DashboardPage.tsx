import { useState, type FormEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from '../api/client'
import { useAuth } from '../auth/useAuth'

const PAGE_SIZE = 10
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export function DashboardPage() {
  const { credentials, user, logout } = useAuth()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(0)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const isManager = user?.role === 'MANAGER'

  // useQuery: "keep this server data fresh for me". The page number is part of the key,
  // so each page is cached separately. keepPreviousData keeps the old rows on screen
  // while the next page loads, so the table doesn't flash.
  const requests = useQuery({
    queryKey: ['reimbursements', page],
    queryFn: () => api.listReimbursements(credentials!, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  })

  // useMutation: "change something on the server". On success we mark every page as
  // stale and jump to page 0, where the newest request now is.
  const create = useMutation({
    mutationFn: () => api.createReimbursement(credentials!, { amount: Number(amount), description }),
    onSuccess: () => {
      setAmount('')
      setDescription('')
      setPage(0)
      queryClient.invalidateQueries({ queryKey: ['reimbursements'] })
    },
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    create.mutate()
  }

  const data = requests.data
  return (
    <main className="page">
      <header className="topbar">
        <h1>Reimbursements</h1>
        <span>
          Signed in as <strong>{user?.username}</strong> ({user?.role.toLowerCase()}){' '}
          <button className="link" onClick={logout}>
            Log out
          </button>
        </span>
      </header>

      {!isManager && (
        <section className="card">
          <h2>New request</h2>
          {create.isError && <ErrorMessage error={create.error} />}
          <form onSubmit={handleSubmit} className="inline">
            <label>
              Amount (USD)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </label>
            <label>
              Description
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                required
              />
            </label>
            <button type="submit" disabled={create.isPending}>
              {create.isPending ? 'Submitting…' : 'Submit'}
            </button>
          </form>
        </section>
      )}

      <section className="card">
        <h2>{isManager ? 'All requests' : 'My requests'}</h2>
        {requests.isPending && <p>Loading…</p>}
        {requests.isError && (
          <p className="error" role="alert">
            Could not load requests.
          </p>
        )}
        {data && data.totalElements === 0 && <p>No requests yet.</p>}
        {data && data.totalElements > 0 && (
          <>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  {isManager && <th>Employee</th>}
                  <th>Amount</th>
                  <th>Description</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    {isManager && <td>{r.username}</td>}
                    <td>{money.format(r.amount)}</td>
                    <td>{r.description}</td>
                    <td>{dateTime.format(new Date(r.createdAt))}</td>
                    <td>
                      <span className={`status status-${r.status.toLowerCase()}`}>{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <nav className="pager" aria-label="Pages">
              <button onClick={() => setPage((p) => p - 1)} disabled={page === 0}>
                Previous
              </button>
              <span>
                Page {data.page + 1} of {data.totalPages} ({data.totalElements} total)
              </span>
              <button onClick={() => setPage((p) => p + 1)} disabled={page + 1 >= data.totalPages}>
                Next
              </button>
            </nav>
          </>
        )}
      </section>
    </main>
  )
}

/** Shows the API's own field messages on a 400, a clear sentence for 403, a generic one otherwise. */
function ErrorMessage({ error }: { error: Error }) {
  let text = 'Could not submit the request.'
  if (error instanceof ApiError) {
    if (error.status === 403) text = 'Only employees can submit requests.'
    const fields = Object.entries(error.fieldErrors)
    if (error.status === 400 && fields.length > 0) {
      text = fields.map(([field, message]) => `${field}: ${message}`).join('; ')
    }
  }
  return (
    <p className="error" role="alert">
      {text}
    </p>
  )
}
