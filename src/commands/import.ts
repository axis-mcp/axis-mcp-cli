import fs from 'fs/promises'
import type { Command } from 'commander'
import { loadRegistry, saveRegistry } from '../lib/registry.js'
import { RegistrySchema } from '../lib/types.js'
import { success, error, warn, info } from '../utils/output.js'

interface ImportOptions {
  merge?: boolean
  overwrite?: boolean
}

export function registerImport(program: Command): void {
  program
    .command('import <file>')
    .description('Import servers from a previously exported registry JSON file')
    .option('--merge', 'Merge imported servers with existing registry (default: skip conflicts)')
    .option('--overwrite', 'Overwrite existing servers on conflict')
    .action(async (file: string, opts: ImportOptions) => {
      try {
        const content = await fs.readFile(file, 'utf-8').catch(() => {
          throw new Error(`File not found: ${file}. Check the path and try again.`)
        })

        let parsed: unknown
        try {
          parsed = JSON.parse(content)
        } catch {
          throw new Error(`File "${file}" is not valid JSON.`)
        }

        const result = RegistrySchema.safeParse(parsed)
        if (!result.success) {
          throw new Error(
            `File "${file}" does not match the axis registry schema. ` +
            `Make sure it was exported with "axis export".`
          )
        }

        const imported = result.data
        const current = await loadRegistry()
        let added = 0
        let skipped = 0
        let overwritten = 0

        for (const [name, entry] of Object.entries(imported.servers)) {
          if (current.servers[name]) {
            if (opts.overwrite) {
              current.servers[name] = entry
              overwritten++
            } else {
              warn(`Skipped "${name}" — already exists. Use --overwrite to replace.`)
              skipped++
            }
          } else {
            current.servers[name] = entry
            added++
          }
        }

        await saveRegistry(current)

        const parts: string[] = []
        if (added > 0) parts.push(`${added} added`)
        if (overwritten > 0) parts.push(`${overwritten} overwritten`)
        if (skipped > 0) parts.push(`${skipped} skipped`)

        success(`Import complete: ${parts.join(', ')}.`)
        info(`Run "axis list" to see your servers.`)
      } catch (err) {
        error(err instanceof Error ? err.message : String(err))
        process.exit(1)
      }
    })
}
