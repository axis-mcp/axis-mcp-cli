import type { Command } from 'commander'
import { loadRegistry, saveRegistry } from '../lib/registry.js'
import { getMcpctlDir } from '../lib/paths.js'
import { ensureDir } from '../utils/fs-utils.js'
import { success, info, bold } from '../utils/output.js'

export function registerInit(program: Command): void {
  program
    .command('init')
    .description('Interactive setup for axis')
    .action(async () => {
      console.log(bold('axis setup'))
      console.log('--------------------')
      info('This will initialize your axis config directory.')
      console.log()

      const axisDir = getMcpctlDir()
      await ensureDir(axisDir)

      const registry = await loadRegistry()

      // Ensure registry exists
      await saveRegistry(registry)

      console.log()
      success(`axis initialized at ${axisDir}`)
      console.log()
      console.log('Next steps:')
      console.log('  axis search filesystem     Search for servers')
      console.log('  axis add npm:<package>     Add a server by npm package')
      console.log('  axis list                  List your servers')
      console.log('  axis enable <name>         Enable a server in your clients')
      console.log()
    })
}
