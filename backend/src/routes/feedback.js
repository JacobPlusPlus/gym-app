import { Router } from 'express'
import requireAuth from '../auth/requireAuth.js'
import {
  FEEDBACK_TYPES,
  MESSAGE_MAX,
  MESSAGE_MIN,
  buildIssue,
  createGitHubIssue,
  createRateLimiter,
} from '../feedback/feedback.js'

const router = Router()
const HOUR_MS = 60 * 60 * 1000
const perUser = createRateLimiter({ limit: 5, windowMs: HOUR_MS })
const overall = createRateLimiter({ limit: 50, windowMs: HOUR_MS })
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/

// POST /api/feedback
router.post('/', requireAuth, async (req, res) => {
  const { type, message } = req.body ?? {}
  const text = typeof message === 'string' ? message.trim() : ''

  if (!Object.hasOwn(FEEDBACK_TYPES, type) || text.length < MESSAGE_MIN || text.length > MESSAGE_MAX) {
    return res.status(400).json({
      error: `Choose a feedback type and write ${MESSAGE_MIN}-${MESSAGE_MAX} characters`,
    })
  }

  const { GITHUB_TOKEN: token, GITHUB_REPO: repo } = process.env
  if (!token || !REPO_PATTERN.test(repo ?? '')) {
    return res.status(503).json({ error: 'Feedback is not set up on this server yet' })
  }

  if (!perUser(req.user.id) || !overall('all')) {
    return res.status(429).json({ error: 'You have sent a lot of feedback. Please try again later.' })
  }

  try {
    const issue = await createGitHubIssue(buildIssue({ type, message: text }), { token, repo })
    // the issue is public and does not name the user, this log line links the two
    console.log(`feedback: created issue #${issue.number} for user ${req.user.id}`)
    res.status(201).json(issue)
  } catch (error) {
    console.error('feedback: could not create GitHub issue:', error.message)
    res.status(502).json({ error: 'Could not send feedback right now. Please try again later.' })
  }
})

export default router
