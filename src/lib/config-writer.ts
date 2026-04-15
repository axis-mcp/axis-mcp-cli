import fs from 'fs/promises'
import path from 'path'
import { getClientConfigPath } from './paths.js'
import { ClientConfigSchema, type ClientConfig, type Target } from './types.js'
import { atomicWrite, backupFile, ensureDir, fileExists } from '../utils/fs-utils.js'

const EMPTY_CONFIG: ClientConfig = { mcpServers: {} }

export async function readClientConfig(target: Target): Promise<ClientConfig> {
  const configPath = getClientConfigPath(target)
  const exists = await fileExists(configPath)
  if (!exists) {
    return { mcpServers: {} }
  }
  try {
    const content = await fs.readFile(configPath, 'utf-8')
    const data = JSON.parse(content) as unknown
    const result = ClientConfigSchema.safeParse(data)
    if (!result.success) {
      return { mcpServers: {} }
    }
    return result.data
  } catch {
    return { mcpServers: {} }
  }
}

export async function writeClientConfig(target: Target, config: ClientConfig): Promise<void> {
  const configPath = getClientConfigPath(target)
  await ensureDir(path.dirname(configPath))
  await atomicWrite(configPath, JSON.stringify(config, null, 2))
}

export async function backupClientConfig(target: Target): Promise<string> {
  const configPath = getClientConfigPath(target)
  const exists = await fileExists(configPath)
  if (!exists) {
    throw new Error(
      `No config file found for ${target} at ${configPath}. Nothing to back up.`
    )
  }
  return backupFile(configPath)
}

export async function addServerToConfig(
  target: Target,
  name: string,
  serverConfig: ClientConfig['mcpServers'][string]
): Promise<void> {
  const config = await readClientConfig(target)
  config.mcpServers[name] = serverConfig
  await writeClientConfig(target, config)
}

export async function removeServerFromConfig(target: Target, name: string): Promise<void> {
  const config = await readClientConfig(target)
  if (!(name in config.mcpServers)) {
    return // Already not present, nothing to do
  }
  const updated = { ...config.mcpServers }
  delete updated[name]
  await writeClientConfig(target, { ...config, mcpServers: updated })
}

export async function serverExistsInConfig(target: Target, name: string): Promise<boolean> {
  const config = await readClientConfig(target)
  return name in config.mcpServers
}

export { EMPTY_CONFIG }
