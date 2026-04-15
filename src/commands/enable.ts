import type { Command } from 'commander'
import { loadRegistry, updateServer } from '../lib/registry.js'
import { addServerToConfig, backupClientConfig } from '../lib/config-writer.js'
import { TARGETS, type Target } from '../lib/types.js'
import { success, error, info, warn } from '../utils/output.js'

interface EnableOptions {
  target?: string
  project?: string
  dryRun?: boolean
  noBackup?: boolean
}

export function registerEnable(program: Command): void {
  program
    .command('enable <name>')
    .description('Enable an MCP server in client config files')
    .option(
      '-t, --target <target>',
      'Target client: claude, cursor, windsurf, or all',
      'all'
    )
    .option('-p, --project <path>', 'Enable for a specific project path only')
    .option('--dry-run', 'Show what would be changed without making changes')
    .option('--no-backup', 'Skip creating backup of config file before modifying')
    .action(async (name: string, opts: EnableOptions) => {
      try {
        const registry = await loadRegistry()
        const server = registry.servers[name]

        if (!server) {
          error(
            `Server "${name}" not found in registry. Run "axis list" to see available servers, or "axis add" to add one.`
          )
          process.exit(1)
        }

        const targets = resolveTargets(opts.target ?? 'all')

        if (opts.dryRun) {
          info(`Dry run — no changes will be made.`)
          for (const t of targets) {
            console.log(`  Would enable "${name}" in ${t} config`)
          }
          return
        }

        for (const t of targets) {
          // Backup existing config
          if (opts.noBackup !== true) {
            try {
              const backupPath = await backupClientConfig(t)
              info(`Backed up ${t} config to ${backupPath}`)
            } catch {
              // No existing config to back up, that's fine
            }
          }

          const serverConfig = {
            command: server.command,
            ...(server.args ? { args: server.args } : {}),
            ...(server.env ? { env: server.env } : {}),
          }

          if (server.env && Object.keys(server.env).length > 0) {
            warn(
              `"${name}" has env vars — these will be stored in plaintext in the ${t} config file.`
            )
          }

          await addServerToConfig(t, name, serverConfig)
          success(`Enabled "${name}" in ${t} config`)
        }

        // Update registry enabled state
        if (opts.project) {
          const projects = [...(server.enabled.projects ?? []), opts.project]
          await updateServer(name, {
            enabled: { ...server.enabled, projects },
          })
        } else {
          await updateServer(name, {
            enabled: { ...server.enabled, global: true },
          })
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
