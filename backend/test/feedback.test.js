import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildIssue, createGitHubIssue, createRateLimiter } from '../src/feedback/feedback.js'

describe('feedback issues', () => {
  it('builds a labelled issue from the first line of the message', () => {
    const issue = buildIssue({ type: 'bug', message: '  \nThe workout timer\n stops after 5 minutes  ' })

    assert.equal(issue.title, '[Bug] The workout timer')
    assert.deepEqual(issue.labels, ['feedback', 'bug'])
    assert.match(issue.body, /\*\*Type:\*\* Bug/)
    assert.match(issue.body, /The workout timer\n stops after 5 minutes/)
  })

  it('uses only the feedback label for "other"', () => {
    assert.deepEqual(buildIssue({ type: 'other', message: 'Just saying hello!' }).labels, ['feedback'])
  })

  it('shortens long titles', () => {
    const { title } = buildIssue({ type: 'idea', message: 'a'.repeat(200) })

    assert.equal(title.length, '[Idea] '.length + 60)
    assert.ok(title.endsWith('…'))
  })

  it('does not notify GitHub users mentioned in the message', () => {
    const issue = buildIssue({ type: 'idea', message: 'Ask @someone and @team-x about this' })

    assert.doesNotMatch(issue.title + issue.body, /@[\w-]/)
    assert.match(issue.body, /@​someone and @​team-x/)
  })
})

describe('GitHub client', () => {
  it('sends the issue to the repository and returns its number and link', async () => {
    let request
    const fetchImpl = async (url, options) => {
      request = { url, options }
      return new Response(JSON.stringify({ number: 42, html_url: 'https://github.com/o/r/issues/42' }), {
        status: 201,
      })
    }

    const issue = { title: 't', body: 'b', labels: ['feedback'] }
    const created = await createGitHubIssue(issue, { token: 'secret', repo: 'o/r', fetchImpl })

    assert.deepEqual(created, { number: 42, url: 'https://github.com/o/r/issues/42' })
    assert.equal(request.url, 'https://api.github.com/repos/o/r/issues')
    assert.equal(request.options.method, 'POST')
    assert.equal(request.options.headers.Authorization, 'Bearer secret')
    assert.deepEqual(JSON.parse(request.options.body), issue)
  })

  it('throws when GitHub refuses the request', async () => {
    const fetchImpl = async () => new Response('{"message":"Bad credentials"}', { status: 401 })

    await assert.rejects(
      createGitHubIssue({ title: 't', body: 'b' }, { token: 'x', repo: 'o/r', fetchImpl }),
      /GitHub responded 401: .*Bad credentials/,
    )
  })
})

describe('rate limiter', () => {
  it('allows the limit per key inside the window, then again after it', () => {
    let time = 0
    const tryHit = createRateLimiter({ limit: 2, windowMs: 1000, now: () => time })

    assert.equal(tryHit('a'), true)
    assert.equal(tryHit('a'), true)
    assert.equal(tryHit('a'), false)
    assert.equal(tryHit('b'), true)

    time = 1001
    assert.equal(tryHit('a'), true)
  })
})
