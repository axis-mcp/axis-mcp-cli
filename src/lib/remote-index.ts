import fs from 'fs/promises'
import path from 'path'
import { getCacheDir } from './paths.js'
import { RemoteIndexSchema, CacheMetaSchema, type RemoteIndex } from './types.js'
import { ensureDir, fileExists } from '../utils/fs-utils.js'

const REMOTE_INDEX_URL =
  'https://raw.githubusercontent.com/axis-mcp/axis-mcp-cli/main/index.json'
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour

export async function fetchRemoteIndex(): Promise<RemoteIndex | null> {
  const cacheDir = getCacheDir()
  const cachePath = path.join(cacheDir, 'index.json')
  const cacheMetaPath = path.join(cacheDir, 'index.meta.json')

  // Check cache freshness
  const cacheExists = await fileExists(cachePath)
  if (cacheExists) {
    try {
      const metaContent = await fs.readFile(cacheMetaPath, 'utf-8')
      const metaResult = CacheMetaSchema.safeParse(JSON.parse(metaContent))
      if (metaResult.success) {
        const age = Date.now() - metaResult.data.fetchedAt
        if (age < CACHE_TTL_MS) {
          const cached = await fs.readFile(cachePath, 'utf-8')
          const indexResult = RemoteIndexSchema.safeParse(JSON.parse(cached))
          if (indexResult.success) {
            return indexResult.data
          }
          // Cached data fails schema — fall through to re-fetch
        }
      }
    } catch {
      // Cache meta unreadable, proceed to fetch
    }
  }

  // Fetch from remote
  try {
    const response = await fetch(REMOTE_INDEX_URL, {
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const raw = await response.json()
    const result = RemoteIndexSchema.safeParse(raw)
    if (!result.success) {
      throw new Error('Remote index returned unexpected schema.')
    }
    const data = result.data

    // Write to cache
    await ensureDir(cacheDir)
    await fs.writeFile(cachePath, JSON.stringify(data, null, 2), 'utf-8')
    await fs.writeFile(
      cacheMetaPath,
      JSON.stringify({ fetchedAt: Date.now() }, null, 2),
      'utf-8'
    )

    return data
  } catch {
    // Network failed — try stale cache
    if (cacheExists) {
      try {
        const cached = await fs.readFile(cachePath, 'utf-8')
        const fallbackResult = RemoteIndexSchema.safeParse(JSON.parse(cached))
        return fallbackResult.success ? fallbackResult.data : null
      } catch {
        return null
      }
    }
    return null
  }
}

export function searchIndex(index: RemoteIndex, query: string) {
  const q = query.toLowerCase()
  return index.servers.filter(
    s =>
      s.name.toLowerCase().includes(q) ||
      (s.description ?? '').toLowerCase().includes(q) ||
      (s.tags ?? []).some(t => t.toLowerCase().includes(q))
  )
}
