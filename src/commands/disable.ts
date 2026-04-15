import type { Command } from 'commander'
import { loadRegistry, updateServer } from '../lib/registry.js'
import { removeServerFromConfig, backupClientConfig } from '../lib/config-writer.js'
import { TARGETS, type Target } from '../lib/types.js'
import { success, error, info, warn } from '../utils/output.js'

interface DisableOptions {
  target?: string
  dryRun?: boolean
  noBackup?: boolean
}

export function registerDisable(program: Command): void {
  program
    .command('disable <name>')
    .description('Disable an MCP server from client config files')
    .option(
      '-t, --target <target>',
      'Target client: claude, cursor, windsurf, or all',
      'all'
    )
    .option('--dry-run', 'Show what would be changed without making changes')
    .option('--no-backup', 'Skip creating backup of config file before modifying')
    .action(async (name: string, opts: DisableOptions) => {
      try {
        const registry = await loadRegistry()
        const server = registry.servers[name]

        if (!server) {
          error(
            `Server "${name}" not found in registry. Run "axis list" to see available servers.`
          )
          process.exit(1)
        }

        const targets = resolveTargets(opts.target ?? 'all')

        if (opts.dryRun) {
          info(`Dry run — no changes will be made.`)
          for (const t of targets) {
            console.log(`  Would disable "${name}" from ${t} config`)
          }
          return
        }

        for (const t of targets) {
          if (opts.noBackup !== true) {
            try {
              const backupPath = await backupClientConfig(t)
              info(`Backed up ${t} config to ${backupPath}`)
            } catch {
              // No existing config to back up
            }
          }

          await removeServerFromConfig(t, name)
          success(`Disabled "${name}" from ${t} config`)
        }

        // Update registry enabled state
        await updateServer(name, {
          enabled: { global: false, projects: [] },
        })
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
