import { useState } from 'react'
import { useAuth } from '../context/useAuth'

const FEEDBACK_TYPES = [
  { value: 'bug', label: 'Bug report' },
  { value: 'idea', label: 'Idea or suggestion' },
  { value: 'other', label: 'Other' },
]
const MESSAGE_MIN = 10
const MESSAGE_MAX = 2000

const Feedback = () => {
  const { apiFetch } = useAuth()
  const [type, setType] = useState('bug')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sentIssue, setSentIssue] = useState(null)

  const length = message.trim().length

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      const issue = await apiFetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, message }),
      })
      setSentIssue(issue)
      setMessage('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Feedback</h1>
          <p className="muted">Found a bug or have an idea? Tell us and the team will pick it up.</p>
        </div>
      </header>

      {sentIssue ? (
        <section className="card">
          <div className="card-header">
            <h2>Thank you!</h2>
            <p className="muted">
              Your feedback is now{' '}
              <a href={sentIssue.url} target="_blank" rel="noreferrer">issue #{sentIssue.number}</a>{' '}
              in our GitHub repository.
            </p>
          </div>
          <button className="btn btn-secondary" type="button" onClick={() => setSentIssue(null)}>
            Send more feedback
          </button>
        </section>
      ) : (
        <section className="card">
          <form className="form-grid" onSubmit={handleSubmit}>
            <label className="form-full">
              Type
              <select className="input" value={type} onChange={(event) => setType(event.target.value)}>
                {FEEDBACK_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="form-full">
              Message
              <textarea
                className="input"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="What happened, or what would you like to see?"
                maxLength={MESSAGE_MAX}
                rows={6}
                required
              />
              <span>{length}/{MESSAGE_MAX} characters (at least {MESSAGE_MIN})</span>
            </label>
            <p className="muted form-full">
              Feedback is posted as a public issue in our GitHub repository, without your name.
              Please don't include passwords or personal details.
            </p>
            {error && <p className="login-notice form-full" role="alert">{error}</p>}
            <button
              className="btn btn-primary form-full"
              type="submit"
              disabled={sending || length < MESSAGE_MIN}
            >
              {sending ? 'Sending...' : 'Send feedback'}
            </button>
          </form>
        </section>
      )}
    </div>
  )
}

export default Feedback
