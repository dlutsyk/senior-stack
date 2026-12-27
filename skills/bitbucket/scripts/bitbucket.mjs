#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  bbCollectPaged,
  bbJson,
  bbText,
  bitbucketConfig,
  die,
  parsePrUrl,
  resolveRepoArgs,
} from './lib/auth.mjs'

function repoApiPath(ws, repo) {
  const owner = encodeURIComponent(ws)
  const slug = encodeURIComponent(repo)
  return `repositories/${owner}/${slug}`
}

function prApiPath(ws, repo, id, suffix = '') {
  const repoPath = repoApiPath(ws, repo)
  const base = `${repoPath}/pullrequests/${id}`
  return suffix ? `${base}/${suffix}` : base
}

function prCreateCollectionPath(ws, repo) {
  const repoPath = repoApiPath(ws, repo)
  return `${repoPath}/pullrequests`
}

function webNewPullRequestUrl(workspace, repoSlug, sourceBranch) {
  const owner = encodeURIComponent(workspace)
  const slug = encodeURIComponent(repoSlug)
  const base = `https://bitbucket.org/${owner}/${slug}/pull-requests/new`
  const q = new URLSearchParams({ source: sourceBranch, t: '1' })
  return `${base}?${q}`
}

function parseUpdatePrArgv(argv) {
  const flags = { title: '', description: '', descriptionFile: '', withEffectiveDefaultReviewers: false }
  const rest = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--title') {
      flags.title = argv[++i] || die('--title requires a value')
      continue
    }
    if (a === '--description') {
      flags.description = argv[++i] || die('--description requires a value')
      continue
    }
    if (a === '--description-file') {
      flags.descriptionFile = argv[++i] || die('--description-file requires a path')
      continue
    }
    if (a === '--with-effective-default-reviewers') {
      flags.withEffectiveDefaultReviewers = true
      continue
    }
    rest.push(a)
  }
  if (flags.description && flags.descriptionFile) {
    die('Pass either --description or --description-file, not both')
  }
  if (flags.descriptionFile) {
    try {
      flags.description = readFileSync(flags.descriptionFile, 'utf8')
    } catch (e) {
      die(`Could not read --description-file: ${e.message}`)
    }
  }
  if (!flags.title && !flags.description && !flags.withEffectiveDefaultReviewers) {
    die('update-pr requires at least one of --title, --description, --description-file, --with-effective-default-reviewers')
  }
  return { flags, rest }
}

function parseCreatePrArgv(argv) {
  const flags = {
    dest: 'main',
    title: '',
    description: '',
    descriptionFile: '',
    withEffectiveDefaultReviewers: false,
    draft: false,
    closeSourceBranch: false,
  }
  const rest = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dest') {
      flags.dest = argv[++i] || die('--dest requires a branch name')
      continue
    }
    if (a === '--title') {
      flags.title = argv[++i] || die('--title requires a value')
      continue
    }
    if (a === '--description') {
      flags.description = argv[++i] || die('--description requires a value')
      continue
    }
    if (a === '--description-file') {
      flags.descriptionFile = argv[++i] || die('--description-file requires a path')
      continue
    }
    if (a === '--with-effective-default-reviewers') {
      flags.withEffectiveDefaultReviewers = true
      continue
    }
    if (a === '--draft') {
      flags.draft = true
      continue
    }
    if (a === '--close-source-branch') {
      flags.closeSourceBranch = true
      continue
    }
    rest.push(a)
  }
  if (flags.description && flags.descriptionFile) {
    die('Pass either --description or --description-file, not both')
  }
  if (flags.descriptionFile) {
    try {
      flags.description = readFileSync(flags.descriptionFile, 'utf8')
    } catch (e) {
      die(`Could not read --description-file: ${e.message}`)
    }
  }
  return { flags, rest }
}

function resolveCreatePrRepo(rest) {
  const { workspace: envWs, repoSlug: envRepo } = bitbucketConfig()
  if (rest.length === 1) {
    if (!envWs || !envRepo) {
      die(
        'create-pr with one argument requires BITBUCKET_WORKSPACE and BITBUCKET_REPO_SLUG in the environment or a .env file, or pass workspace repo_slug source_branch'
      )
    }
    return { workspace: envWs, repoSlug: envRepo, sourceBranch: rest[0] }
  }
  if (rest.length === 3) {
    return { workspace: rest[0], repoSlug: rest[1], sourceBranch: rest[2] }
  }
  die(
    'create-pr: expected <source_branch> (with BITBUCKET_WORKSPACE and BITBUCKET_REPO_SLUG) or <workspace> <repo_slug> <source_branch>'
  )
}

function parseAddCommentArgv(argv) {
  const flags = { message: '', file: '', inline: null, parent: null }
  const rest = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--parent') {
      const id = Number(argv[++i])
      if (!Number.isInteger(id) || id <= 0) die('--parent requires a comment id')
      flags.parent = id
      continue
    }
    if (a === '--message') {
      flags.message = argv[++i] || die('--message requires text')
      continue
    }
    if (a === '--file') {
      flags.file = argv[++i] || die('--file requires a path')
      continue
    }
    if (a === '--inline') {
      const raw = argv[++i] || die('--inline requires "path:line" or "path:line:from"')
      flags.inline = parseInlineSpec(raw)
      continue
    }
    // An unknown or glued flag (e.g. "--inline path:1" as one token) would otherwise post an unanchored comment.
    if (a.startsWith('--')) die('add-comment: unknown argument "' + a + '"')
    rest.push(a)
  }
  if (rest.length !== 1 && rest.length !== 3) {
    die(`add-comment: expected <pr_url> | <pr_id> | <workspace> <repo_slug> <pr_id>, got: ${rest.join(' ')}`)
  }
  return { flags, rest }
}

/**
 * Parse the --inline value into a Bitbucket inline-comment object.
 * Accepted shapes:
 *   path:line                   -> { path, to: <line> }       (post-change side, default)
 *   path:line:from              -> { path, from: <line> }     (pre-change side)
 *   path:to=<line>              -> { path, to: <line> }
 *   path:from=<line>            -> { path, from: <line> }
 * Path may contain colons only inside the leading portion if you stick to the
 * keyed form (to=/from=). Easiest: stick to path:line for post-change anchors.
 */
function parseInlineSpec(raw) {
  const segments = raw.split(':')
  if (segments.length < 2) {
    die(`--inline must look like path:line (got "${raw}")`)
  }
  const lastSeg = segments[segments.length - 1]
  const prevSeg = segments[segments.length - 2]
  // path:line:from form
  if (segments.length >= 3 && lastSeg === 'from' && /^\d+$/.test(prevSeg)) {
    const path = segments.slice(0, -2).join(':')
    return { path, from: parseInt(prevSeg, 10) }
  }
  // path:to=<n> or path:from=<n>
  const kv = lastSeg.match(/^(to|from)=(\d+)$/)
  if (kv) {
    const path = segments.slice(0, -1).join(':')
    return { path, [kv[1]]: parseInt(kv[2], 10) }
  }
  // path:line  (default = post-change side)
  if (/^\d+$/.test(lastSeg)) {
    const path = segments.slice(0, -1).join(':')
    return { path, to: parseInt(lastSeg, 10) }
  }
  die(`--inline could not be parsed: "${raw}". Use path:line, path:line:from, or path:to=N / path:from=N.`)
}

function resolveCommentBody(flags) {
  if (flags.file) {
    try {
      return readFileSync(flags.file, 'utf8')
    } catch (e) {
      die(`Could not read --file: ${e.message}`)
    }
  }
  if (flags.message) return flags.message
  die('add-comment requires --message "…" or --file path/to.md')
}

function resolveListPrsRepo(rest) {
  return resolveWorkspaceRepoOptionalArgs(rest, 'list-prs')
}

function resolveWorkspaceRepoOptionalArgs(rest, commandLabel) {
  const { workspace: envWs, repoSlug: envRepo } = bitbucketConfig()
  if (rest.length === 0) {
    if (!envWs || !envRepo) {
      die(
        `${commandLabel} with no arguments requires BITBUCKET_WORKSPACE and BITBUCKET_REPO_SLUG in the environment or a .env file, or pass workspace repo_slug`
      )
    }
    return { workspace: envWs, repoSlug: envRepo }
  }
  if (rest.length === 2) {
    return { workspace: rest[0], repoSlug: rest[1] }
  }
  die(`${commandLabel}: expected no args (with env defaults) or <workspace> <repo_slug>`)
}

function effectiveDefaultReviewersCollectionPath(workspace, repoSlug) {
  const repoPath = repoApiPath(workspace, repoSlug)
  return `${repoPath}/effective-default-reviewers`
}

async function collectEffectiveDefaultReviewerRows(workspace, repoSlug) {
  const collection = effectiveDefaultReviewersCollectionPath(workspace, repoSlug)
  const path = `${collection}?pagelen=50`
  return bbCollectPaged(path)
}

async function fetchAuthenticatedUserUuid() {
  const data = await bbJson('user')
  return typeof data.uuid === 'string' ? data.uuid : ''
}

function buildReviewersPayloadFromEffectiveRows(rows, authorUuid) {
  const seen = new Set()
  const out = []
  const authorNorm = authorUuid ? authorUuid.toLowerCase() : ''
  for (const row of rows) {
    const uuid = row.user?.uuid
    if (typeof uuid !== 'string' || !uuid) continue
    if (authorNorm && uuid.toLowerCase() === authorNorm) continue
    if (seen.has(uuid.toLowerCase())) continue
    seen.add(uuid.toLowerCase())
    out.push({ uuid })
  }
  return out
}

const COMMANDS = {
  'parse-pr-url': {
    usage: '<url>',
    desc: 'Print workspace, repo_slug, and pull request id (JSON)',
    async run(url) {
      if (!url) die('url required')
      const parsed = parsePrUrl(url)
      if (!parsed) die('Not a recognized Bitbucket Cloud pull request URL')
      console.log(JSON.stringify(parsed, null, 2))
    },
  },

  'get-pr': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id>',
    desc: 'Show pull request metadata (title, state, draft, branches, author, links)',
    async run(...args) {
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(args)
      const data = await bbJson(prApiPath(workspace, repoSlug, pullRequestId))

      console.log(`ID: ${data.id}`)
      console.log(`Title: ${data.title}`)
      console.log(`State: ${data.state}`)
      console.log(`Draft: ${data.draft}`)
      console.log(`Author: ${data.author?.display_name || 'N/A'}`)
      console.log(`Source: ${data.source?.branch?.name || 'N/A'} @ ${data.source?.commit?.hash?.slice(0, 12) || 'N/A'}`)
      console.log(`Destination: ${data.destination?.branch?.name || 'N/A'}`)
      const requesters = (data.participants || [])
        .filter((p) => p.state === 'changes_requested')
        .map((p) => p.user?.display_name || '?')
      console.log(`Changes requested by: ${requesters.length ? requesters.join(', ') : 'none'}`)
      const approvers = (data.participants || []).filter((p) => p.approved).map((p) => p.user?.display_name || '?')
      console.log(`Approved by: ${approvers.length ? approvers.join(', ') : 'none'}`)
      const html = data.links?.html?.href
      if (html) console.log(`URL: ${html}`)
    },
  },

  'list-prs': {
    usage: '[workspace repo_slug]',
    desc: 'List open pull requests, drafts marked [DRAFT] (uses BITBUCKET_WORKSPACE and BITBUCKET_REPO_SLUG when args omitted)',
    async run(...rest) {
      const { workspace, repoSlug } = resolveListPrsRepo(rest)
      const q = new URLSearchParams({ state: 'OPEN', pagelen: '50' })
      const collection = prCreateCollectionPath(workspace, repoSlug)
      const path = `${collection}?${q}`
      const rows = await bbCollectPaged(path)

      if (rows.length === 0) {
        console.log(`No open PRs in ${workspace}/${repoSlug}.`)
        return
      }
      console.log(`Open PRs in ${workspace}/${repoSlug} (${rows.length}):\n`)
      for (const pr of rows) {
        const src = pr.source?.branch?.name || 'N/A'
        const dest = pr.destination?.branch?.name || 'N/A'
        const who = pr.author?.display_name || '?'
        const url = pr.links?.html?.href || ''
        console.log(`#${pr.id}  ${pr.draft ? '[DRAFT] ' : ''}${pr.title}`)
        console.log(`   ${src} → ${dest}  |  ${who}`)
        if (url) console.log(`   ${url}`)
        console.log('')
      }
    },
  },

  'pr-diffstat': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id>',
    desc: 'List changed files (paginated diffstat from API)',
    async run(...args) {
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(args)
      const rows = await bbCollectPaged(prApiPath(workspace, repoSlug, pullRequestId, 'diffstat'))

      for (const row of rows) {
        const status = row.status || '?'
        const oldP = row.old?.path || ''
        const newP = row.new?.path || ''
        const pathOut = newP || oldP
        console.log(`${status}\t${pathOut}`)
      }
    },
  },

  'pr-diff': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id> [--out path]',
    desc: 'Download unified diff (writes file; default temp path printed)',
    async run(...args) {
      const outIdx = args.indexOf('--out')
      let outPath
      if (outIdx !== -1) {
        outPath = args[outIdx + 1]
        args = args.filter((_, i) => i !== outIdx && i !== outIdx + 1)
      }

      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(args)
      const text = await bbText(prApiPath(workspace, repoSlug, pullRequestId, 'diff'))

      const target = outPath || join(tmpdir(), `bb-pr-${workspace}-${repoSlug}-${pullRequestId}.diff`)
      writeFileSync(target, text, 'utf8')
      console.log(`Wrote ${text.length} bytes`)
      console.log(`PATH: ${target}`)
    },
  },

  'get-statuses': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id>',
    desc: 'List CI commit statuses (Pipelines and external builds) for a pull request, with an Overall line (FAILED, INPROGRESS, SUCCESSFUL, NONE)',
    async run(...args) {
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(args)
      const rows = await bbCollectPaged(prApiPath(workspace, repoSlug, pullRequestId, 'statuses'))

      for (const row of rows) {
        console.log(`${row.state}\t${row.name || row.key}\t${row.url || ''}`)
      }
      const states = rows.map((row) => row.state)
      const overall = states.some((s) => s === 'FAILED' || s === 'STOPPED')
        ? 'FAILED'
        : states.includes('INPROGRESS')
          ? 'INPROGRESS'
          : states.length
            ? 'SUCCESSFUL'
            : 'NONE'
      console.log(`Overall: ${overall}`)
    },
  },

  'get-mergeability': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id>',
    desc: 'List merge checks (git conflicts, approvals, builds, tasks, branch rules) with an Overall line (BLOCKED, PENDING, CLEAR); lists conflicting files when the PR has conflicts',
    async run(...args) {
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(args)
      const rows = await bbCollectPaged(prApiPath(workspace, repoSlug, pullRequestId, 'mergeability/checks'))

      for (const row of rows) {
        const detail = row.reason || (row.observed ? JSON.stringify(row.observed) : '')
        console.log(`${row.status}\t${row.blocking ? 'blocking' : '-'}\t${row.check?.kind || row.type}\t${detail}`)
      }
      const git = rows.find((row) => row.type === 'git_mergeability_check')
      if (git?.reason === 'conflicts') {
        for (const c of await bbCollectPaged(prApiPath(workspace, repoSlug, pullRequestId, 'conflicts'))) {
          console.log(`CONFLICT\t${c.path}\t${c.scenario}`)
        }
      }
      const blocked = rows.some((row) => row.blocking || (row.required && row.status === 'FAILED'))
      const pending = rows.some((row) => row.status === 'UNKNOWN' || row.status === 'PENDING')
      console.log(`Overall: ${blocked ? 'BLOCKED' : pending ? 'PENDING' : 'CLEAR'}`)
    },
  },

  'list-comments': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id> [--full]',
    desc: 'List pull request comments (activity). --full prints untruncated bodies, inline anchors, and resolution state.',
    async run(...args) {
      const full = args.includes('--full')
      const positional = args.filter((a) => a !== '--full')
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(positional)
      const rows = await bbCollectPaged(prApiPath(workspace, repoSlug, pullRequestId, 'comments'))

      for (const c of rows) {
        const who = c.user?.display_name || '?'
        const when = c.created_on || ''
        const raw = typeof c.content?.raw === 'string' ? c.content.raw : ''
        const content = full ? raw : raw.replace(/\s+/g, ' ').slice(0, 200)
        let anchor = ''
        if (c.inline) {
          const line = c.inline.to ?? c.inline.from ?? '?'
          anchor = ' [' + c.inline.path + ':' + line + ']'
        }
        let state = ''
        if (full && c.resolution) state = ' (resolved by ' + (c.resolution.user?.display_name || '?') + ')'
        const deleted = c.deleted ? ' (deleted)' : ''
        let ids = ''
        if (full) {
          const reply = c.parent ? ' (reply to #' + c.parent.id + ')' : ''
          ids = ' #' + c.id + reply
        }
        console.log(`--- ${who} @ ${when}${anchor}${state}${deleted}${ids}`)
        console.log(content)
      }
    },
  },

  'add-comment': {
    usage:
      '<pr_url|pr_id|workspace repo_slug pr_id> (--message "…" | --file path) [--inline path:line | path:line:from | path:to=N | path:from=N] [--parent comment_id]',
    desc:
      'Post a PR comment. Without --inline the comment is a general PR comment; with --inline it anchors to a file/line; with --parent it replies in that comment\'s thread (ids from list-comments --full). App password needs Pull requests: Write.',
    async run(...argv) {
      const { flags, rest } = parseAddCommentArgv(argv)
      const raw = resolveCommentBody(flags).trim()
      if (!raw) die('Comment body is empty')

      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(rest)
      const path = prApiPath(workspace, repoSlug, pullRequestId, 'comments')
      const body = { content: { raw } }
      if (flags.inline) body.inline = flags.inline
      if (flags.parent) body.parent = { id: flags.parent }
      const data = await bbJson(path, { method: 'POST', body })
      const html = data.links?.html?.href
      if (html) {
        console.log(html)
      } else {
        console.log(JSON.stringify({ id: data.id, created_on: data.created_on }, null, 2))
      }
    },
  },

  'resolve-comment': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id> --id comment_id [--undo]',
    desc: 'Resolve a top-level comment thread (ids from list-comments --full); --undo reopens it. App password needs Pull requests: Write.',
    async run(...argv) {
      const undo = argv.includes('--undo')
      const idIdx = argv.indexOf('--id')
      const commentId = idIdx === -1 ? '' : argv[idIdx + 1]
      if (!/^\d+$/.test(commentId || '')) die('resolve-comment needs --id <numeric comment_id>')
      const rest = argv.filter((a, i) => a !== '--undo' && i !== idIdx && i !== idIdx + 1)
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(rest)
      await bbJson(prApiPath(workspace, repoSlug, pullRequestId, `comments/${commentId}/resolve`), {
        method: undo ? 'DELETE' : 'POST',
      })
      console.log(undo ? `Reopened #${commentId}` : `Resolved #${commentId}`)
    },
  },

  'request-changes': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id> [--undo]',
    desc: 'Mark the PR "Changes requested" as the authenticated user; --undo withdraws it. App password needs Pull requests: Write.',
    async run(...args) {
      const undo = args.includes('--undo')
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(args.filter((a) => a !== '--undo'))
      await bbJson(prApiPath(workspace, repoSlug, pullRequestId, 'request-changes'), {
        method: undo ? 'DELETE' : 'POST',
      })
      console.log(undo ? 'Changes request withdrawn' : 'Changes requested')
    },
  },

  'approve': {
    usage: '<pr_url|pr_id|workspace repo_slug pr_id> [--undo]',
    desc: 'Approve the PR as the authenticated user; --undo withdraws the approval. App password needs Pull requests: Write.',
    async run(...args) {
      const undo = args.includes('--undo')
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(args.filter((a) => a !== '--undo'))
      await bbJson(prApiPath(workspace, repoSlug, pullRequestId, 'approve'), {
        method: undo ? 'DELETE' : 'POST',
      })
      console.log(undo ? 'Approval withdrawn' : 'Approved')
    },
  },

  'whoami': {
    usage: '',
    desc: 'Verify credentials against Bitbucket API',
    async run() {
      const data = await bbJson('user')
      console.log(`Username: ${data.username}`)
      console.log(`Display name: ${data.display_name}`)
      console.log(`UUID: ${data.uuid}`)
      const { workspace, repoSlug } = bitbucketConfig()
      if (workspace) console.log(`Default workspace (env): ${workspace}`)
      if (repoSlug) console.log(`Default repo (env): ${repoSlug}`)
    },
  },

  'list-effective-default-reviewers': {
    usage: '[workspace repo_slug]',
    desc:
      'List effective default reviewers (repo + project; uses BITBUCKET_WORKSPACE and BITBUCKET_REPO_SLUG when args omitted)',
    async run(...rest) {
      const { workspace, repoSlug } = resolveWorkspaceRepoOptionalArgs(rest, 'list-effective-default-reviewers')
      const rows = await collectEffectiveDefaultReviewerRows(workspace, repoSlug)

      if (rows.length === 0) {
        console.log(`No effective default reviewers configured for ${workspace}/${repoSlug}.`)
        return
      }
      console.log(`Effective default reviewers for ${workspace}/${repoSlug} (${rows.length}):\n`)
      for (const row of rows) {
        const u = row.user || {}
        const name = u.display_name || '?'
        const uname = u.username || u.nickname || ''
        const uuid = u.uuid || ''
        const rtype = row.reviewer_type || '?'
        const line = uname
          ? name + ' (@' + uname + ')  ' + uuid + '  [' + rtype + ']'
          : name + '  ' + uuid + '  [' + rtype + ']'
        console.log(line)
      }
    },
  },

  'update-pr': {
    usage:
      '<pr_url|pr_id|workspace repo_slug pr_id> [--title text] [--description text | --description-file path] [--with-effective-default-reviewers]',
    desc: 'Update PR title, description or reviewers (replaces the reviewer list; app password needs Pull requests: Write)',
    async run(...argv) {
      const { flags, rest } = parseUpdatePrArgv(argv)
      const { workspace, repoSlug, pullRequestId } = resolveRepoArgs(rest)
      const body = {}
      if (flags.title) body.title = flags.title
      if (flags.description) body.description = flags.description
      if (flags.withEffectiveDefaultReviewers) {
        const pr = await bbJson(prApiPath(workspace, repoSlug, pullRequestId))
        const rows = await collectEffectiveDefaultReviewerRows(workspace, repoSlug)
        const reviewers = buildReviewersPayloadFromEffectiveRows(rows, pr.author?.uuid)
        if (reviewers.length === 0) die('No effective default reviewers to set (empty config or only the PR author)')
        body.reviewers = reviewers
      }
      const data = await bbJson(prApiPath(workspace, repoSlug, pullRequestId), { method: 'PUT', body })
      const html = data.links?.html?.href
      if (html) console.log(html)
      else console.log(JSON.stringify({ id: data.id, title: data.title, state: data.state }, null, 2))
    },
  },

  'create-pr': {
    usage:
      '<source_branch> | <workspace> <repo_slug> <source_branch> [--dest branch] [--title text] [--description text | --description-file path] [--draft] [--with-effective-default-reviewers]',
    desc: 'Create a pull request via API (app password needs Pull requests: Write)',
    async run(...argv) {
      const { flags, rest } = parseCreatePrArgv(argv)
      const { workspace, repoSlug, sourceBranch } = resolveCreatePrRepo(rest)
      const title = flags.title || 'Pull request: ' + sourceBranch
      const body = {
        title,
        ...(flags.description ? { description: flags.description } : {}),
        source: { branch: { name: sourceBranch } },
        destination: { branch: { name: flags.dest } },
        ...(flags.draft ? { draft: true } : {}),
        ...(flags.closeSourceBranch ? { close_source_branch: true } : {}),
      }

      if (flags.withEffectiveDefaultReviewers) {
        const rows = await collectEffectiveDefaultReviewerRows(workspace, repoSlug)
        const authorUuid = await fetchAuthenticatedUserUuid()
        const reviewers = buildReviewersPayloadFromEffectiveRows(rows, authorUuid)
        if (reviewers.length > 0) {
          body.reviewers = reviewers
        } else {
          console.warn(
            'Note: --with-effective-default-reviewers produced no reviewers (empty config or only the authenticated user). Creating PR without reviewers field.'
          )
        }
      }

      const path = prCreateCollectionPath(workspace, repoSlug)
      const fallbackUrl = webNewPullRequestUrl(workspace, repoSlug, sourceBranch)
      try {
        const data = await bbJson(path, { method: 'POST', body })
        const html = data.links?.html?.href
        if (html) {
          console.log(html)
        } else {
          console.log(JSON.stringify(data, null, 2))
        }
      } catch (err) {
        const msg = err.message || String(err)
        const needsWrite =
          msg.includes('403') || ['privilege', 'scopes', 'write:pullrequest'].some((k) => msg.toLowerCase().includes(k))
        if (needsWrite) {
          console.error('ERROR: ' + msg)
          console.error(
            '\nBitbucket app password must include Pull requests — Write (to create or update a PR). ' +
              'Read-only tokens can still use get-pr, pr-diff, etc.'
          )
          console.error('\nOpen in browser to create a PR manually:\n' + fallbackUrl)
          process.exit(1)
        }
        throw err
      }
    },
  },
}

const [command, ...args] = process.argv.slice(2)

if (!command || command === 'help' || !COMMANDS[command]) {
  console.log('Usage: node bitbucket.mjs <command> [args]\n')
  console.log('Auth: environment or a .env file in the cwd or a parent directory — BITBUCKET_USERNAME, BITBUCKET_APP_PASSWORD')
  console.log('Optional defaults: BITBUCKET_WORKSPACE, BITBUCKET_REPO_SLUG\n')
  console.log('Commands:')
  for (const [name, { usage, desc }] of Object.entries(COMMANDS)) {
    console.log('  ' + name + ' ' + usage)
    console.log('    ' + desc + '\n')
  }
  process.exit(command && command !== 'help' ? 1 : 0)
}

try {
  await COMMANDS[command].run(...args)
} catch (err) {
  console.error(`ERROR: ${err.message}`)
  process.exit(1)
}
