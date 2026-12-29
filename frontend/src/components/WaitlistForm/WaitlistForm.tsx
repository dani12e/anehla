import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import './WaitlistForm.css'

type Status = 'idle' | 'sending' | 'done'

const GENERAL_ERROR =
  'We could not add you just now. Please try again, or email info@anehla.com.'

function WaitlistForm() {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const doneRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (status === 'done') doneRef.current?.focus()
  }, [status])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    setError('')

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY
    if (!accessKey) {
      setError('The waitlist is not connected yet, so nothing was sent. Please email info@anehla.com.')
      return
    }

    setStatus('sending')
    try {
      const data = new FormData(form)
      data.append('access_key', accessKey)
      data.append('subject', 'New Anehla waitlist signup')
      const response = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: data })
      const result: { success?: boolean } = await response.json()
      if (!response.ok || !result.success) throw new Error('Rejected')
      setStatus('done')
    } catch {
      setError(GENERAL_ERROR)
      setStatus('idle')
    }
  }

  if (status === 'done') {
    return (
      <div className="waitlist-done" role="status">
        <h3 ref={doneRef} tabIndex={-1}>You’re on the waitlist.</h3>
        <p>We’ll email you when there is news about Anehla or something to try.</p>
      </div>
    )
  }

  return (
    <form className="waitlist-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="waitlist-name">First name</label>
        <input id="waitlist-name" name="name" type="text" autoComplete="given-name" required />
      </div>
      <div className="field">
        <label htmlFor="waitlist-email">Email address</label>
        <input id="waitlist-email" name="email" type="email" autoComplete="email" required />
      </div>
      {/* Hidden from people. Web3Forms rejects entries where a bot ticks it. */}
      <input type="checkbox" name="botcheck" className="botcheck" tabIndex={-1} aria-hidden="true" />

      <button type="submit" className="btn" disabled={status === 'sending'}>
        {status === 'sending' ? 'Joining…' : 'Join the waitlist'}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      <p className="form-note">
        We’ll use your details to send updates about Anehla. See the <Link to="/privacy">privacy policy</Link>.
      </p>
    </form>
  )
}

export default WaitlistForm
