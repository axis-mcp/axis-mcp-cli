import type { Command } from 'commander'
import { loadRegistry } from '../lib/registry.js'
import {
  readClientConfig,
  writeClientConfig,
  backupClientConfig,
} from '../lib/config-writer.js'
import { TARGETS, type Target } from '../lib/types.js'
import { success, error, info, warn } from '../utils/output.js'

interface SyncOptions {
  target?: string
  dryRun?: boolean
  noBackup?: boolean
}

export function registerSync(program: Command): void {
  program
    .command('sync')
    .description('Sync registry enabled servers to client config files')
    .option(
      '-t, --target <target>',
      'Target client: claude, cursor, windsurf, or all',
      'all'
    )
    .option('--dry-run', 'Show what would be changed without making changes')
    .option('--no-backup', 'Skip creating backups before syncing')
    .action(async (opts: SyncOptions) => {
      try {
        const registry = await loadRegistry()
        const servers = Object.values(registry.servers)
        const enabledServers = servers.filter(s => s.enabled.global)
        const targets = resolveTargets(opts.target ?? 'all')

        if (opts.dryRun) {
          info(`Dry run — no changes will be made.`)
          for (const t of targets) {
            console.log(`\n  Target: ${t}`)
            console.log(`  Servers to enable: ${enabledServers.map(s => s.name).join(', ') || '(none)'}`)
          }
          return
        }

        for (const t of targets) {
          if (opts.noBackup !== true) {
            try {
              const backupPath = await backupClientConfig(t)
              info(`Backed up ${t} config to ${backupPath}`)
            } catch {
              // No existing config
            }
          }

          // Read current config and rebuild mcpServers from enabled registry entries
          const currentConfig = await readClientConfig(t)
          const newMcpServers: Record<string, { command: string; args?: string[]; env?: Record<string, string> }> = {}

          for (const server of enabledServers) {
            if (server.env && Object.keys(server.env).length > 0) {
              warn(
                `"${server.name}" has env vars — these will be stored in plaintext in the ${t} config file.`
              )
            }
            newMcpServers[server.name] = {
              command: server.command,
              ...(server.args ? { args: server.args } : {}),
              ...(server.env ? { env: server.env } : {}),
            }
          }

          // Keep any servers in the config that aren't in our registry
          for (const [name, cfg] of Object.entries(currentConfig.mcpServers)) {
            if (!registry.servers[name]) {
              newMcpServers[name] = cfg
            }
          }

          await writeClientConfig(t, { mcpServers: newMcpServers })
          success(
            `Synced ${enabledServers.length} server(s) to ${t} config`
          )
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })
}

function resolveTargets(target: string): Target[] {
  if (target === 'all') return [...TARGETS]
  if (TARGETS.includes(target as Target)) return [target as Target]
  warn(`Unknown target "${target}". Valid targets: claude, cursor, windsurf, all`)
  return []
}
