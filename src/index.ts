#!/usr/bin/env node
import { Command } from 'commander'
import { registerAdd } from './commands/add.js'
import { registerRemove } from './commands/remove.js'
import { registerEnable } from './commands/enable.js'
import { registerDisable } from './commands/disable.js'
import { registerList } from './commands/list.js'
import { registerFavorite } from './commands/favorite.js'
import { registerSync } from './commands/sync.js'
import { registerSearch } from './commands/search.js'
import { registerExport } from './commands/export.js'
import { registerImport } from './commands/import.js'
import { registerInit } from './commands/init.js'
import { registerStatus } from './commands/status.js'
import { registerLogin, registerLogout } from './commands/login.js'
import { registerMarketplace } from './commands/marketplace.js'

const program = new Command()

program
  .name('axis')
  .description('Manage MCP (Model Context Protocol) servers across Claude, Cursor, and Windsurf')
  .version('0.1.0')

registerAdd(program)
registerRemove(program)
registerEnable(program)
registerDisable(program)
registerList(program)
registerFavorite(program)
registerSync(program)
registerSearch(program)
registerExport(program)
registerImport(program)
registerInit(program)
registerStatus(program)
registerLogin(program)
registerLogout(program)
registerMarketplace(program)

program.parseAsync(process.argv).catch(err => {
  console.error('error ' + (err instanceof Error ? err.message : String(err)))
  process.exit(1)
})
