import fs from 'fs/promises'
import type { Command } from 'commander'
import { loadRegistry } from '../lib/registry.js'
import { success, error, printJson } from '../utils/output.js'

interface ExportOptions {
  output?: string
}

export function registerExport(program: Command): void {
  program
    .command('export')
    .description('Export the local registry to a JSON file')
    .option(
      '-o, --output <file>',
      'Output file path (defaults to stdout)'
    )
    .action(async (opts: ExportOptions) => {
      try {
        const registry = await loadRegistry()
        const json = JSON.stringify(registry, null, 2)

        if (opts.output) {
          await fs.writeFile(opts.output, json, 'utf-8')
          success(`Exported registry to ${opts.output}`)
        } else {
          printJson(registry)
        }
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })
}
