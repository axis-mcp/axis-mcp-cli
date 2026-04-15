import type { Command } from 'commander'
import { loadRegistry } from '../lib/registry.js'
import { table, info, printJson } from '../utils/output.js'
import chalk from 'chalk'

interface ListOptions {
  enabled?: boolean
  favorites?: boolean
  json?: boolean
}

export function registerList(program: Command): void {
  program
    .command('list')
    .alias('ls')
    .description('List MCP servers in the local registry')
    .option('-e, --enabled', 'Show only globally enabled servers')
    .option('-f, --favorites', 'Show only favorited servers')
    .option('--json', 'Output as JSON')
    .action(async (opts: ListOptions) => {
      try {
        const registry = await loadRegistry()
        let servers = Object.values(registry.servers)

        if (opts.enabled) {
          servers = servers.filter(s => s.enabled.global)
        }
        if (opts.favorites) {
          servers = servers.filter(s => s.favorite)
        }

        if (opts.json) {
          printJson(servers)
          return
        }

        if (servers.length === 0) {
          info('No servers found. Use "axis add <source>" to add one.')
          return
        }

        const headers = ['Name', 'Source', 'Enabled', 'Favorite', 'Tags']
        const rows = servers.map(s => [
          chalk.bold(s.name),
          s.source,
          s.enabled.global ? chalk.green('yes') : chalk.dim('no'),
          s.favorite ? chalk.yellow('yes') : chalk.dim('no'),
          (s.tags ?? []).join(', ') || chalk.dim('—'),
        ])

        table(headers, rows)
        console.log(`\n${servers.length} server(s) in registry.`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('error ' + msg)
        process.exit(1)
      }
    })
}
