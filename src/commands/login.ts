import type { Command } from 'commander'
import fs from 'fs/promises'
import { getAuthPath, getMcpctlDir } from '../lib/paths.js'
import { ensureDir } from '../utils/fs-utils.js'
import { atomicWrite } from '../utils/fs-utils.js'
import { success, error, info, bold } from '../utils/output.js'

const AXIS_API = 'https://axis-mcp.live/api/marketplace/servers'

interface AuthFile {
  apiKey: string
  savedAt: string
}

export async function loadAuth(): Promise<AuthFile | null> {
  try {
    const raw = await fs.readFile(getAuthPath(), 'utf-8')
    return JSON.parse(raw) as AuthFile
  } catch {
    return null
  }
}

export function registerLogin(program: Command): void {
  program
    .command('login')
    .description('Save your Axis API key for marketplace access')
    .argument('<api-key>', 'Your Axis API key (from axis-mcp.live/dashboard)')
    .action(async (apiKey: string) => {
      if (!apiKey.startsWith('axis_live_')) {
        error('Invalid API key format. Keys start with axis_live_')
        error('Get your key at: axis-mcp.live/dashboard/keys')
        process.exit(1)
      }

      // Verify key against the API
      info('Verifying API key...')
      try {
        const res = await fetch(AXIS_API, {
          headers: { Authorization: `Bearer ${apiKey}` },
        })
        if (res.status === 401) {
          error('API key not recognised. Check your key at axis-mcp.live/dashboard/keys')
          process.exit(1)
        }
      } catch {
        // Network failure — save anyway, verify later
        info('Could not reach axis-mcp.live — key saved, will verify on next use.')
      }

      await ensureDir(getMcpctlDir())
      const auth: AuthFile = { apiKey, savedAt: new Date().toISOString() }
      await atomicWrite(getAuthPath(), JSON.stringify(auth, null, 2))

      console.log()
      success('API key saved to ~/.axis/auth.json')
      console.log()
      console.log(bold('Next steps:'))
      console.log('  axis marketplace    Browse and enable Axis servers')
      console.log()
    })
}

export function registerLogout(program: Command): void {
  program
    .command('logout')
    .description('Remove your saved Axis API key')
    .action(async () => {
      try {
        await fs.unlink(getAuthPath())
        success('Logged out — API key removed from ~/.axis/auth.json')
      } catch {
        info('No saved API key found.')
      }
    })
}
