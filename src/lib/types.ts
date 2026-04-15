import { z } from 'zod'

export type Target = 'claude' | 'cursor' | 'windsurf'
export const TARGETS: Target[] = ['claude', 'cursor', 'windsurf']

export const McpServerConfigSchema = z.object({
  command: z.string(),
  args: z.array(z.string()).optional(),
  env: z.record(z.string()).optional(),
})
export type McpServerConfig = z.infer<typeof McpServerConfigSchema>

export const ClientConfigSchema = z.object({
  mcpServers: z.record(McpServerConfigSchema),
})
export type ClientConfig = z.infer<typeof ClientConfigSchema>

export const EnabledSchema = z.object({
  global: z.boolean(),
  projects: z.array(z.string()),
})
export type Enabled = z.infer<typeof EnabledSchema>

export const ServerEntrySchema = z.object({
  name: z.string(),
  source: z.string(),
  command: z.string(),
  args: z.array(z.string()).optional(),
  env: z.record(z.string()).optional(),
  enabled: EnabledSchema,
  favorite: z.boolean(),
  installedAt: z.string(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
})
export type ServerEntry = z.infer<typeof ServerEntrySchema>

export const RegistrySchema = z.object({
  version: z.string(),
  servers: z.record(ServerEntrySchema),
})
export type Registry = z.infer<typeof RegistrySchema>

export const RemoteServerEntrySchema = z.object({
  name: z.string(),
  package: z.string().optional(),
  source: z.string(),
  command: z.string(),
  args: z.array(z.string()).optional(),
  env: z.record(z.string()).optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  stars: z.number().optional(),
})
export type RemoteServerEntry = z.infer<typeof RemoteServerEntrySchema>

export const RemoteIndexSchema = z.object({
  version: z.string(),
  updatedAt: z.string(),
  servers: z.array(RemoteServerEntrySchema),
})
export type RemoteIndex = z.infer<typeof RemoteIndexSchema>

export const CacheMetaSchema = z.object({
  fetchedAt: z.number(),
})
export type CacheMeta = z.infer<typeof CacheMetaSchema>
