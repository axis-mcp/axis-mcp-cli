import { getRegistryPath } from './paths.js'
import { RegistrySchema, type Registry, type ServerEntry } from './types.js'
import { readJsonFile, writeJsonFile } from '../utils/fs-utils.js'

const EMPTY_REGISTRY: Registry = {
  version: '1',
  servers: {},
}

export async function loadRegistry(): Promise<Registry> {
  const data = await readJsonFile<unknown>(getRegistryPath())
  if (data === null) {
    return { ...EMPTY_REGISTRY, servers: {} }
  }
  const result = RegistrySchema.safeParse(data)
  if (!result.success) {
    // Return empty registry if file is malformed
    return { ...EMPTY_REGISTRY, servers: {} }
  }
  return result.data
}

export async function saveRegistry(registry: Registry): Promise<void> {
  await writeJsonFile(getRegistryPath(), registry)
}

export async function addServer(entry: ServerEntry): Promise<void> {
  const registry = await loadRegistry()
  registry.servers[entry.name] = entry
  await saveRegistry(registry)
}

export async function removeServer(name: string): Promise<void> {
  const registry = await loadRegistry()
  if (!(name in registry.servers)) {
    throw new Error(`Server "${name}" not found in registry. Run "axis list" to see available servers.`)
  }
  const updated = { ...registry.servers }
  delete updated[name]
  await saveRegistry({ ...registry, servers: updated })
}

export function getServer(registry: Registry, name: string): ServerEntry | undefined {
  return registry.servers[name]
}

export async function updateServer(name: string, updates: Partial<ServerEntry>): Promise<void> {
  const registry = await loadRegistry()
  if (!(name in registry.servers)) {
    throw new Error(`Server "${name}" not found in registry. Run "axis list" to see available servers.`)
  }
  registry.servers[name] = { ...registry.servers[name]!, ...updates }
  await saveRegistry(registry)
}

export function listServers(registry: Registry): ServerEntry[] {
  return Object.values(registry.servers)
}
