import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, parse, resolve } from 'node:path'

const API_ROOT = 'https://api.bitbucket.org/2.0'

const ENV_FILE = findEnvFile(process.cwd())
let loaded = false
let AUTH

function findEnvFile(startDir) {
  let current = resolve(startDir)
  const root = parse(current).root

  while (true) {
    const candidate = join(current, '.env')
    if (existsSync(candidate) && readFileSync(candidate, 'utf8').includes('BITBUCKET_USERNAME=')) return candidate
    if (current === root) return join(resolve(startDir), '.env')
    current = dirname(current)
  }
}

function loadEnv() {
  if (loaded) return
  loaded = true

  let content
  try {
    content = readFileSync(ENV_FILE, 'utf8')
  } catch {
    return
  }

  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    const value = trimmed.slice(eqIdx + 1).trim()
    if (!process.env[key]) process.env[key] = value
  }
}

function ensureAuth() {
  loadEnv()
  const user = process.env.BITBUCKET_USERNAME
  const pass = process.env.BITBUCKET_APP_PASSWORD
  if (!user || !pass || pass === 'your-app-password-here') {
    console.error(`ERROR: ${ENV_FILE} not found or incomplete for Bitbucket.`)
    console.error('Set BITBUCKET_USERNAME and BITBUCKET_APP_PASSWORD in the environment or in a .env file.')
    console.error('App passwords: https://bitbucket.org/account/settings/app-passwords/')
    process.exit(1)
  }
  AUTH = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`
}

export function bitbucketConfig() {
  loadEnv()
  return {
    workspace: process.env.BITBUCKET_WORKSPACE || '',
    repoSlug: process.env.BITBUCKET_REPO_SLUG || '',
  }
}

export function resolveRepoArgs(args) {
  const urlArg = args.find((a) => /^https?:\/\//i.test(a))
  if (urlArg) {
    const parsed = parsePrUrl(urlArg)
    if (!parsed) throw new Error(`Could not parse Bitbucket PR URL: ${urlArg}`)
    return parsed
  }

  const { workspace, repoSlug } = bitbucketConfig()

  if (args.length === 1 && /^\d+$/.test(args[0])) {
    if (!workspace || !repoSlug) {
      throw new Error(
        'PR id only: set BITBUCKET_WORKSPACE and BITBUCKET_REPO_SLUG in the environment or a .env file, or pass workspace repo id'
      )
    }
    return { workspace, repoSlug, pullRequestId: args[0] }
  }

  if (args.length >= 3) {
    return { workspace: args[0], repoSlug: args[1], pullRequestId: args[2] }
  }

  throw new Error('Expected <pr_url> | <pr_id> (with env defaults) | <workspace> <repo_slug> <pr_id>')
}

export function parsePrUrl(href) {
  try {
    const u = new URL(href)
    if (!u.hostname.includes('bitbucket.org')) return null
    const parts = u.pathname.split('/').filter(Boolean)
    const prIdx = parts.indexOf('pull-requests')
    if (prIdx < 2 || prIdx + 1 >= parts.length) return null
    const workspace = parts[0]
    const repoSlug = parts[1]
    const pullRequestId = parts[prIdx + 1]
    if (!/^\d+$/.test(pullRequestId)) return null
    return { workspace, repoSlug, pullRequestId }
  } catch {
    return null
  }
}

function apiUrl(pathOrUrl) {
  if (pathOrUrl.startsWith('http')) return pathOrUrl
  const relative = pathOrUrl.replace(/^\//, '')
  return `${API_ROOT}/${relative}`
}

export async function bbJson(pathOrUrl, { method = 'GET', body } = {}) {
  ensureAuth()
  const url = apiUrl(pathOrUrl)

  const options = {
    method,
    headers: {
      Authorization: AUTH,
      Accept: 'application/json',
    },
  }

  if (body) {
    options.headers['Content-Type'] = 'application/json'
    options.body = typeof body === 'string' ? body : JSON.stringify(body)
  }

  const res = await fetch(url, options)
  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const msg = data?.error?.message || data?.message || JSON.stringify(data) || res.statusText
    throw new Error(`HTTP ${res.status}: ${msg}`)
  }

  return data
}

export async function bbCollectPaged(firstPath) {
  const values = []
  const relative = firstPath.replace(/^\//, '')
  let next = `${API_ROOT}/${relative}`

  while (next) {
    const data = await bbJson(next)
    if (Array.isArray(data.values)) values.push(...data.values)
    next = data.next || null
  }

  return values
}

export async function bbText(pathOrUrl) {
  ensureAuth()
  const url = apiUrl(pathOrUrl)

  const res = await fetch(url, {
    headers: {
      Authorization: AUTH,
      Accept: 'text/plain',
    },
  })

  const text = await res.text()
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 500)}`)
  }

  return text
}

export function die(msg) {
  console.error(`ERROR: ${msg}`)
  process.exit(1)
}
