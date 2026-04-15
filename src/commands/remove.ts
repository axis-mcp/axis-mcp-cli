import type { Command } from 'commander'
import { removeServer } from '../lib/registry.js'
import { TARGETS } from '../lib/types.js'
import { removeServerFromConfig } from '../lib/config-writer.js'
import { success, error, info } from '../utils/output.js'

interface RemoveOptions {
  purge?: boolean
}

export function registerRemove(program: Command): void {
  program
    .command('remove <name>')
    .alias('rm')
    .description('Remove an MCP server from the local registry')
    .option(
      '--purge',
      'Also remove the server from all client config files (Claude, Cursor, Windsurf)'
    )
    .action(async (name: string, opts: RemoveOptions) => {
      try {
        if (opts.purge) {
          for (const target of TARGETS) {
            await removeServerFromConfig(target, name)
          }
          info(`Removed "${name}" from all client configs.`)
        }

        await removeServer(name)
        success(`Removed server "${name}" from registry.`)
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })
}
