import type { Command } from 'commander'
import { loadRegistry } from '../lib/registry.js'
import { readClientConfig } from '../lib/config-writer.js'
import { TARGETS } from '../lib/types.js'
import { getClientConfigPath } from '../lib/paths.js'
import { info, bold, printJson } from '../utils/output.js'
import chalk from 'chalk'
import Table from 'cli-table3'

interface StatusOptions {
  json?: boolean
}

export function registerStatus(program: Command): void {
  program
    .command('status')
    .description('Show sync status — which servers are enabled in which clients')
    .option('--json', 'Output as JSON')
    .action(async (opts: StatusOptions) => {
      try {
        const registry = await loadRegistry()
        const servers = Object.values(registry.servers)

        const clientConfigs: Record<string, Set<string>> = {}
        for (const t of TARGETS) {
          const config = await readClientConfig(t)
          clientConfigs[t] = new Set(Object.keys(config.mcpServers))
        }

        if (opts.json) {
          const output = servers.map(s => ({
            name: s.name,
            registryEnabled: s.enabled.global,
            clients: Object.fromEntries(
              TARGETS.map(t => [t, clientConfigs[t]!.has(s.name)])
            ),
          }))
          printJson(output)
          return
        }

        if (servers.length === 0) {
          info('No servers in registry. Use "axis add <source>" to add one.')
          return
        }

        console.log(bold('Server Sync Status'))
        console.log()

        const t = new Table({
          head: ['Server', 'Registry', ...TARGETS.map(t => t.charAt(0).toUpperCase() + t.slice(1))],
          style: { head: [], border: [] },
        })

        for (const server of servers) {
          const row = [
            chalk.bold(server.name),
            server.enabled.global ? chalk.green('enabled') : chalk.dim('disabled'),
            ...TARGETS.map(target =>
              clientConfigs[target]!.has(server.name)
                ? chalk.green('yes')
                : chalk.dim('no')
            ),
          ]
          t.push(row)
        }

        console.log(t.toString())
        console.log()

        // Show config file locations
        console.log(bold('Config file locations:'))
        for (const target of TARGETS) {
          const path = getClientConfigPath(target)
          const present = clientConfigs[target]!.size > 0 || (await configExists(target))
          console.log(
            `  ${target.padEnd(10)} ${chalk.dim(path)} ${present ? chalk.green('(found)') : chalk.dim('(not found)')}`
          )
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('error ' + msg)
        process.exit(1)
      }
    })
}

async function configExists(target: (typeof TARGETS)[number]): Promise<boolean> {
  const { fileExists } = await import('../utils/fs-utils.js')
  return fileExists(getClientConfigPath(target))
}
