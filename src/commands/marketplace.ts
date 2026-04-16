import type { Command } from 'commander'
import { checkbox } from '@inquirer/prompts'
import { loadAuth } from './login.js'
import { loadRegistry, saveRegistry } from '../lib/registry.js'
import { success, error, info, bold, dim } from '../utils/output.js'

const AXIS_API = 'https://axis-mcp.live/api/marketplace/servers'

interface RemoteServer {
  slug: string
  name: string
  description: string
  tier: 'free' | 'pro'
  category: string
  available: boolean
  is_enabled: boolean
  mcpUrl?: string
}

async function fetchServers(apiKey?: string): Promise<RemoteServer[]> {
  const headers: Record<string, string> = {}
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`

  const res = await fetch(AXIS_API, { headers })
  if (!res.ok) throw new Error(`Failed to fetch servers (${res.status})`)
  const data = (await res.json()) as { servers: RemoteServer[] }
  return data.servers
}

export function registerMarketplace(program: Command): void {
  program
    .command('marketplace')
    .description('Browse and enable Axis MCP servers')
    .action(async () => {
      console.log()
      console.log(bold('Axis Marketplace'))
      console.log(dim('────────────────────────────────────────'))

      // Load auth (optional)
      const auth = await loadAuth()
      if (!auth) {
        info('Not logged in — showing free servers only.')
        info(`To access Pro servers: ${bold('axis login <api-key>')}`)
        info(`Get a key at: ${bold('https://axis-mcp.live/dashboard/keys')}`)
        console.log()
      }

      // Fetch catalogue
      let servers: RemoteServer[]
      try {
        servers = await fetchServers(auth?.apiKey)
      } catch (err) {
        error('Could not reach axis-mcp.live. Check your connection.')
        process.exit(1)
      }

      const available = servers.filter((s) => s.available)
      const comingSoon = servers.filter((s) => !s.available)

      if (available.length === 0) {
        info('No servers available yet. Check back soon.')
        process.exit(0)
      }

      // Build checkbox choices grouped by category
      const choices = available.map((s) => ({
        name: `${s.name.padEnd(28)} ${dim(s.description)}`,
        value: s.slug,
        checked: s.is_enabled,
        disabled: s.tier === 'pro' && !auth
          ? '(Pro — run: axis login <key>)'
          : false,
      }))

      // Show coming-soon as a separate info block
      if (comingSoon.length > 0) {
        console.log(dim(`  Coming soon: ${comingSoon.map((s) => s.name).join(', ')}`))
        console.log('')
      }

      let selected: string[]
      try {
        selected = await checkbox({
          message: 'Select servers to enable (Space to toggle, Enter to confirm)',
          choices,
          pageSize: 12,
        })
      } catch {
        // Ctrl+C
        console.log()
        info('Cancelled.')
        process.exit(0)
      }

      if (!auth) {
        // No auth — just update local registry for free servers
        const registry = await loadRegistry()
        for (const server of available) {
          const isSelected = selected.includes(server.slug)
          if (isSelected && server.mcpUrl) {
            if (!registry.servers[server.slug]) {
              registry.servers[server.slug] = {
                name: server.slug,
                source: `remote:${server.slug}`,
                command: 'npx',
                args: ['-y', '@modelcontextprotocol/server-sse', server.mcpUrl],
                env: {},
                enabled: { global: true, projects: [] },
                favorite: false,
                installedAt: new Date().toISOString(),
                description: server.description,
                tags: [server.category.toLowerCase()],
              }
            } else {
              registry.servers[server.slug].enabled.global = true
            }
          } else if (!isSelected && registry.servers[server.slug]) {
            registry.servers[server.slug].enabled.global = false
          }
        }
        await saveRegistry(registry)
        console.log()
        success(`Updated local registry.`)
        info('Run axis enable <name> --target all to sync to your MCP clients.')
        console.log()
        return
      }

      // Authenticated — sync to Axis API and local registry
      const previouslyEnabled = new Set(available.filter((s) => s.is_enabled).map((s) => s.slug))
      const nowEnabled = new Set(selected)

      const toEnable = selected.filter((slug) => !previouslyEnabled.has(slug))
      const toDisable = [...previouslyEnabled].filter((slug) => !nowEnabled.has(slug))

      if (toEnable.length === 0 && toDisable.length === 0) {
        console.log()
        info('No changes made.')
        console.log()
        return
      }

      // Push changes to Axis API
      const toggles = [
        ...toEnable.map((slug) => ({ slug, enable: true })),
        ...toDisable.map((slug) => ({ slug, enable: false })),
      ]

      for (const { slug, enable } of toggles) {
        try {
          await fetch(AXIS_API, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${auth.apiKey}`,
            },
            body: JSON.stringify({ slug, enable }),
          })
        } catch {
          error(`Failed to sync ${slug} — check your connection.`)
        }
      }

      // Update local registry
      const registry = await loadRegistry()
      for (const server of available) {
        const isSelected = selected.includes(server.slug)
        if (isSelected && server.mcpUrl) {
          if (!registry.servers[server.slug]) {
            registry.servers[server.slug] = {
              name: server.slug,
              source: `remote:${server.slug}`,
              command: 'npx',
              args: ['-y', '@modelcontextprotocol/server-sse', server.mcpUrl],
              env: {},
              enabled: { global: true, projects: [] },
              favorite: false,
              installedAt: new Date().toISOString(),
              description: server.description,
              tags: [server.category.toLowerCase()],
            }
          } else {
            registry.servers[server.slug].enabled.global = true
          }
        } else if (!isSelected && registry.servers[server.slug]) {
          registry.servers[server.slug].enabled.global = false
        }
      }
      await saveRegistry(registry)

      console.log()
      if (toEnable.length > 0) {
        success(`Enabled: ${toEnable.join(', ')}`)
      }
      if (toDisable.length > 0) {
        info(`Disabled: ${toDisable.join(', ')}`)
      }
      console.log()
      info(`Run ${bold('axis enable <name> --target all')} to sync to your MCP clients.`)
      console.log()
    })
}
