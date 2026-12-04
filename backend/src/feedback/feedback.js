// turns feedback from the app into a GitHub issue

// `label` uses GitHub's default labels, every issue also gets `feedback`
export const FEEDBACK_TYPES = {
  bug: { title: 'Bug', label: 'bug' },
  idea: { title: 'Idea', label: 'enhancement' },
  other: { title: 'Other', label: null },
}

export const MESSAGE_MIN = 10
export const MESSAGE_MAX = 2000
const TITLE_SUMMARY_MAX = 60

// "@name" in an issue notifies that GitHub user, a zero-width space after @ stops it
function breakMentions(text) {
  return text.replace(/@(?=[\w-])/g, '@​')
}

function summarize(message) {
  const firstLine = message.split('\n').find((line) => line.trim()) ?? ''
  const oneLine = firstLine.replace(/\s+/g, ' ').trim()
  return oneLine.length > TITLE_SUMMARY_MAX
    ? `${oneLine.slice(0, TITLE_SUMMARY_MAX - 1).trimEnd()}…`
    : oneLine
}

export function buildIssue({ type, message }) {
  const feedbackType = FEEDBACK_TYPES[type]
  const text = breakMentions(message.trim())

  return {
    title: `[${feedbackType.title}] ${summarize(text)}`,
    body: [
      `**Type:** ${feedbackType.title}`,
      '',
      '### Message',
      '',
      text,
      '',
      '---',
      '_Sent from the GymApp feedback form._',
    ].join('\n'),
    labels: feedbackType.label ? ['feedback', feedbackType.label] : ['feedback'],
  }
}

// POST /repos/{owner}/{repo}/issues, see https://docs.github.com/rest/issues/issues#create-an-issue
export async function createGitHubIssue(issue, { token, repo, fetchImpl = fetch }) {
  const response = await fetchImpl(`https://api.github.com/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'gym-app-feedback',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify(issue),
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300)
    throw new Error(`GitHub responded ${response.status}: ${detail}`)
  }

  const created = await response.json()
  return { number: created.number, url: created.html_url }
}

// allows `limit` hits per key inside a sliding window, kept in memory
export function createRateLimiter({ limit, windowMs, now = Date.now }) {
  const hits = new Map()

  return function tryHit(key) {
    const since = now() - windowMs
    const recent = (hits.get(key) ?? []).filter((time) => time > since)
    if (recent.length >= limit) {
      hits.set(key, recent)
      return false
    }
    recent.push(now())
    hits.set(key, recent)
    return true
  }
}
