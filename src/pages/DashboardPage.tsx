import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from '../api/client'
import { useAuth } from '../auth/useAuth'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function DashboardPage() {
  const { credentials, logout } = useAuth()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')

  // useQuery: "keep this server data fresh for me". It handles loading, errors and caching.
  const requests = useQuery({
    queryKey: ['reimbursements'],
    queryFn: () => api.listReimbursements(credentials!),
  })

  // useMutation: "change something on the server". On success we mark the list as stale,
  // so useQuery fetches it again and the new row shows up.
  const create = useMutation({
    mutationFn: () => api.createReimbursement(credentials!, { amount: Number(amount), description }),
    onSuccess: () => {
      setAmount('')
      setDescription('')
      queryClient.invalidateQueries({ queryKey: ['reimbursements'] })
    },
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    create.mutate()
  }

  return (
    <main className="page">
      <header className="topbar">
        <h1>Reimbursements</h1>
        <span>
          Signed in as <strong>{credentials?.username}</strong>{' '}
          <button className="link" onClick={logout}>
            Log out
          </button>
        </span>
      </header>

      <section className="card">
        <h2>New request</h2>
        {create.isError && (
          <p className="error" role="alert">
            {create.error instanceof ApiError && create.error.status === 403
              ? 'Only employees can submit requests.'
              : 'Could not submit the request.'}
          </p>
        )}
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
            <input value={description} onChange={(e) => setDescription(e.target.value)} required />
          </label>
          <button type="submit" disabled={create.isPending}>
            {create.isPending ? 'Submitting…' : 'Submit'}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>All requests</h2>
        {requests.isPending && <p>Loading…</p>}
        {requests.isError && (
          <p className="error" role="alert">
            Could not load requests.
          </p>
        )}
        {requests.data && requests.data.length === 0 && <p>No requests yet.</p>}
        {requests.data && requests.data.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.data.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.userId}</td>
                  <td>{money.format(r.amount)}</td>
                  <td>{r.description}</td>
                  <td>
                    <span className={`status status-${r.status.toLowerCase()}`}>{r.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
