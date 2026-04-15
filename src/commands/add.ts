import type { Command } from 'commander'
import { addServer, loadRegistry } from '../lib/registry.js'
import type { ServerEntry } from '../lib/types.js'
import { success, error, warn } from '../utils/output.js'

interface AddOptions {
  name?: string
  command?: string
  args?: string[]
  description?: string
  tags?: string[]
  overwrite?: boolean
}

export function registerAdd(program: Command): void {
  program
    .command('add <source>')
    .description('Add an MCP server to the local registry')
    .option('-n, --name <alias>', 'Alias to use for this server')
    .option('-c, --command <cmd>', 'Command to run the server')
    .option('-a, --args <args...>', 'Arguments for the server command')
    .option('-d, --description <desc>', 'Description of the server')
    .option('-t, --tags <tags...>', 'Tags for the server')
    .option('--overwrite', 'Overwrite existing server with same name')
    .action(async (source: string, opts: AddOptions) => {
      try {
        const registry = await loadRegistry()

        // Derive name from source if not provided
        let name = opts.name
        if (!name) {
          name = deriveNameFromSource(source)
        }

        if (registry.servers[name] && !opts.overwrite) {
          error(
            `Server "${name}" already exists. Use --overwrite to replace it, or --name to use a different alias.`
          )
          process.exit(1)
        }

        // Derive command from source if not provided
        let command: string | undefined | null = opts.command
        if (!command) {
          command = deriveCommandFromSource(source)
        }

        if (!command) {
          error(
            `Could not determine command for source "${source}". Use --command to specify one explicitly.`
          )
          process.exit(1)
          return
        }

        const entry: ServerEntry = {
          name,
          source,
          command: command as string,
          args: opts.args,
          enabled: { global: false, projects: [] },
          favorite: false,
          installedAt: new Date().toISOString(),
          description: opts.description,
          tags: opts.tags,
        }

        await addServer(entry)

        if (opts.overwrite && registry.servers[name]) {
          warn(`Replaced existing server "${name}".`)
        } else {
          success(`Added server "${name}" (source: ${source})`)
        }
        console.log(`  Run "axis enable ${name} --target claude" to enable it.`)
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })
}

function deriveNameFromSource(source: string): string {
  // npm:@scope/package -> package
  // npm:package -> package
  // github:user/repo -> repo
  // local:./path/to/thing -> thing
  if (source.startsWith('npm:')) {
    const pkg = source.slice(4)
    const parts = pkg.split('/')
    return parts[parts.length - 1]!.replace(/^@/, '')
  }
  if (source.startsWith('github:')) {
    const repo = source.slice(7)
    return repo.split('/')[1] ?? repo
  }
  if (source.startsWith('local:')) {
    const p = source.slice(6)
    const parts = p.replace(/\\/g, '/').split('/')
    return parts[parts.length - 1] ?? p
  }
  // Bare package name
  const parts = source.split('/')
  return parts[parts.length - 1]!.replace(/^@/, '')
}

function deriveCommandFromSource(source: string): string | null {
  if (source.startsWith('npm:')) {
    return 'npx'
  }
  if (source.startsWith('local:')) {
    return source.slice(6)
  }
  // Default to npx for bare package names
  if (!source.startsWith('github:')) {
    return 'npx'
  }
  return null
}
