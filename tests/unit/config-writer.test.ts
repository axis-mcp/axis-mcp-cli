import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { randomUUID } from 'crypto'

let tmpDir: string

beforeEach(async () => {
  tmpDir = path.join(os.tmpdir(), `axis-cfg-test-${randomUUID()}`)
  await fs.mkdir(tmpDir, { recursive: true })
  vi.spyOn(os, 'homedir').mockReturnValue(tmpDir)
  // Clear platform so Claude uses Linux path (predictable in CI)
  Object.defineProperty(process, 'platform', { value: 'linux', writable: true })
})

afterEach(async () => {
  vi.restoreAllMocks()
  await fs.rm(tmpDir, { recursive: true, force: true })
})

describe('config-writer', () => {
  describe('readClientConfig', () => {
    it('returns empty mcpServers when config file does not exist', async () => {
      const { readClientConfig } = await import('../../src/lib/config-writer.js')
      const config = await readClientConfig('claude')
      expect(config.mcpServers).toEqual({})
    })

    it('reads existing config correctly', async () => {
      const configDir = path.join(tmpDir, '.config', 'Claude')
      await fs.mkdir(configDir, { recursive: true })
      const data = {
        mcpServers: {
          'my-server': { command: 'npx', args: ['-y', 'my-pkg'] },
        },
      }
      await fs.writeFile(
        path.join(configDir, 'claude_desktop_config.json'),
        JSON.stringify(data),
        'utf-8'
      )

      const { readClientConfig } = await import('../../src/lib/config-writer.js')
      const config = await readClientConfig('claude')
      expect(config.mcpServers['my-server']).toBeDefined()
      expect(config.mcpServers['my-server']!.command).toBe('npx')
    })

    it('returns empty mcpServers when config is malformed', async () => {
      const configDir = path.join(tmpDir, '.config', 'Claude')
      await fs.mkdir(configDir, { recursive: true })
      await fs.writeFile(
        path.join(configDir, 'claude_desktop_config.json'),
        'not json',
        'utf-8'
      )

      const { readClientConfig } = await import('../../src/lib/config-writer.js')
      const config = await readClientConfig('claude')
      expect(config.mcpServers).toEqual({})
    })
  })

  describe('writeClientConfig', () => {
    it('writes config to the correct path', async () => {
      const { writeClientConfig, readClientConfig } = await import('../../src/lib/config-writer.js')
      const cfg = {
        mcpServers: {
          'test-server': { command: 'node', args: ['server.js'] },
        },
      }

      await writeClientConfig('claude', cfg)
      const read = await readClientConfig('claude')
      expect(read.mcpServers['test-server']!.command).toBe('node')
    })

    it('creates parent directories if missing', async () => {
      const { writeClientConfig } = await import('../../src/lib/config-writer.js')
      // The config dir doesn't exist yet under our tmpDir
      await writeClientConfig('cursor', { mcpServers: {} })

      // Should not throw; cursor config dir is ~/.cursor/
      const cursorDir = path.join(tmpDir, '.cursor')
      const stat = await fs.stat(cursorDir)
      expect(stat.isDirectory()).toBe(true)
    })

    it('performs atomic write (uses .tmp file)', async () => {
      // We verify atomicity by checking that a .tmp file doesn't linger
      const { writeClientConfig } = await import('../../src/lib/config-writer.js')
      const { getClientConfigPath } = await import('../../src/lib/paths.js')

      await writeClientConfig('claude', { mcpServers: {} })
      const configPath = getClientConfigPath('claude')
      const tmpPath = `${configPath}.tmp`

      // .tmp should not exist after write completes
      await expect(fs.access(tmpPath)).rejects.toThrow()
      // but the real file should exist
      await expect(fs.access(configPath)).resolves.toBeUndefined()
    })
  })

  describe('backupClientConfig', () => {
    it('creates a backup file with timestamp', async () => {
      const configDir = path.join(tmpDir, '.config', 'Claude')
      await fs.mkdir(configDir, { recursive: true })
      await fs.writeFile(
        path.join(configDir, 'claude_desktop_config.json'),
        JSON.stringify({ mcpServers: {} }),
        'utf-8'
      )

      const { backupClientConfig } = await import('../../src/lib/config-writer.js')
      const backupPath = await backupClientConfig('claude')

      expect(backupPath).toContain('.backup-')
      const stat = await fs.stat(backupPath)
      expect(stat.isFile()).toBe(true)
    })

    it('throws when config file does not exist', async () => {
      const { backupClientConfig } = await import('../../src/lib/config-writer.js')
      await expect(backupClientConfig('claude')).rejects.toThrow()
    })
  })

  describe('addServerToConfig', () => {
    it('adds a server to the config', async () => {
      const { addServerToConfig, readClientConfig } = await import('../../src/lib/config-writer.js')
      await addServerToConfig('cursor', 'my-server', { command: 'node', args: ['run.js'] })
      const config = await readClientConfig('cursor')
      expect(config.mcpServers['my-server']!.command).toBe('node')
    })
  })

  describe('removeServerFromConfig', () => {
    it('removes a server from the config', async () => {
      const { addServerToConfig, removeServerFromConfig, readClientConfig } = await import(
        '../../src/lib/config-writer.js'
      )
      await addServerToConfig('windsurf', 'to-remove', { command: 'npx' })
      await removeServerFromConfig('windsurf', 'to-remove')
      const config = await readClientConfig('windsurf')
      expect(config.mcpServers['to-remove']).toBeUndefined()
    })

    it('does not throw when server is not in config', async () => {
      const { removeServerFromConfig } = await import('../../src/lib/config-writer.js')
      await expect(removeServerFromConfig('claude', 'nonexistent')).resolves.toBeUndefined()
    })
  })
})
