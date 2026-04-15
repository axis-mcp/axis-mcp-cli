import type { Command } from 'commander'
import { loadRegistry, updateServer } from '../lib/registry.js'
import { success, error } from '../utils/output.js'

export function registerFavorite(program: Command): void {
  program
    .command('favorite <name>')
    .description('Mark an MCP server as a favorite')
    .action(async (name: string) => {
      try {
        const registry = await loadRegistry()
        if (!registry.servers[name]) {
          error(
            `Server "${name}" not found in registry. Run "axis list" to see available servers.`
          )
          process.exit(1)
        }
        await updateServer(name, { favorite: true })
        success(`Marked "${name}" as a favorite.`)
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })

  program
    .command('unfavorite <name>')
    .description('Remove an MCP server from favorites')
    .action(async (name: string) => {
      try {
        const registry = await loadRegistry()
        if (!registry.servers[name]) {
          error(
            `Server "${name}" not found in registry. Run "axis list" to see available servers.`
          )
          process.exit(1)
        }
        await updateServer(name, { favorite: false })
        success(`Removed "${name}" from favorites.`)
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })
}
