import type { Command } from 'commander'
import { fetchRemoteIndex, searchIndex } from '../lib/remote-index.js'
import { table, info, error, printJson, warn } from '../utils/output.js'
import chalk from 'chalk'

interface SearchOptions {
  json?: boolean
}

export function registerSearch(program: Command): void {
  program
    .command('search <query>')
    .description('Search the community MCP server index')
    .option('--json', 'Output as JSON')
    .action(async (query: string, opts: SearchOptions) => {
      try {
        const index = await fetchRemoteIndex()

        if (!index) {
          warn(
            'Could not fetch the community index (network unavailable and no cache). ' +
            'Check your internet connection and try again.'
          )
          process.exit(1)
        }

        const results = searchIndex(index, query)

        if (opts.json) {
          printJson(results)
          return
        }

        if (results.length === 0) {
          info(`No servers found matching "${query}".`)
          return
        }

        const headers = ['Name', 'Description', 'Tags', 'Stars', 'Source']
        const rows = results.map(s => [
          chalk.bold(s.name),
          s.description ?? chalk.dim('—'),
          (s.tags ?? []).join(', ') || chalk.dim('—'),
          s.stars !== undefined ? String(s.stars) : chalk.dim('—'),
          s.source,
        ])

        table(headers, rows)
        console.log(
          `\n${results.length} result(s). Use "axis add <source>" to add a server.`
        )
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })
}
