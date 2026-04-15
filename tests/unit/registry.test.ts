import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { randomUUID } from 'crypto'

// Use a temp directory for each test to avoid polluting ~/.axis
let tmpDir: string

beforeEach(async () => {
  tmpDir = path.join(os.tmpdir(), `axis-test-${randomUUID()}`)
  await fs.mkdir(tmpDir, { recursive: true })

  // Mock homedir to point to our temp dir
  vi.spyOn(os, 'homedir').mockReturnValue(tmpDir)
})

afterEach(async () => {
  vi.restoreAllMocks()
  await fs.rm(tmpDir, { recursive: true, force: true })
})

describe('registry', () => {
  describe('loadRegistry', () => {
    it('returns empty registry when file does not exist', async () => {
      const { loadRegistry } = await import('../../src/lib/registry.js')
      const registry = await loadRegistry()
      expect(registry.version).toBe('1')
      expect(registry.servers).toEqual({})
    })

    it('loads existing registry from file', async () => {
      const registryDir = path.join(tmpDir, '.axis')
      await fs.mkdir(registryDir, { recursive: true })
      const data = {
        version: '1',
        servers: {
          test: {
            name: 'test',
            source: 'npm:test-pkg',
            command: 'npx',
            args: ['-y', 'test-pkg'],
            enabled: { global: true, projects: [] },
            favorite: false,
            installedAt: '2026-01-01T00:00:00.000Z',
          },
        },
      }
      await fs.writeFile(
        path.join(registryDir, 'registry.json'),
        JSON.stringify(data),
        'utf-8'
      )

      const { loadRegistry } = await import('../../src/lib/registry.js')
      const registry = await loadRegistry()
      expect(registry.servers['test']).toBeDefined()
      expect(registry.servers['test']!.name).toBe('test')
    })

    it('returns empty registry when file is malformed JSON', async () => {
      const registryDir = path.join(tmpDir, '.axis')
      await fs.mkdir(registryDir, { recursive: true })
      await fs.writeFile(
        path.join(registryDir, 'registry.json'),
        'this is not json',
        'utf-8'
      )

      const { loadRegistry } = await import('../../src/lib/registry.js')
      const registry = await loadRegistry()
      expect(registry.servers).toEqual({})
    })
  })

  describe('addServer', () => {
    it('adds a server entry to the registry', async () => {
      const { addServer, loadRegistry } = await import('../../src/lib/registry.js')

      const entry = {
        name: 'my-server',
        source: 'npm:my-server-pkg',
        command: 'npx',
        args: ['-y', 'my-server-pkg'],
        enabled: { global: false, projects: [] },
        favorite: false,
        installedAt: new Date().toISOString(),
        description: 'A test server',
        tags: ['test'],
      }

      await addServer(entry)
      const registry = await loadRegistry()
      expect(registry.servers['my-server']).toBeDefined()
      expect(registry.servers['my-server']!.source).toBe('npm:my-server-pkg')
    })

    it('overwrites existing server with same name', async () => {
      const { addServer, loadRegistry } = await import('../../src/lib/registry.js')

      const entry1 = {
        name: 'my-server',
        source: 'npm:old-pkg',
        command: 'npx',
        enabled: { global: false, projects: [] },
        favorite: false,
        installedAt: new Date().toISOString(),
      }
      const entry2 = { ...entry1, source: 'npm:new-pkg' }

      await addServer(entry1)
      await addServer(entry2)
      const registry = await loadRegistry()
      expect(registry.servers['my-server']!.source).toBe('npm:new-pkg')
    })
  })

  describe('removeServer', () => {
    it('removes an existing server', async () => {
      const { addServer, removeServer, loadRegistry } = await import('../../src/lib/registry.js')

      await addServer({
        name: 'to-remove',
        source: 'npm:pkg',
        command: 'npx',
        enabled: { global: false, projects: [] },
        favorite: false,
        installedAt: new Date().toISOString(),
      })

      await removeServer('to-remove')
      const registry = await loadRegistry()
      expect(registry.servers['to-remove']).toBeUndefined()
    })

    it('throws an error when server does not exist', async () => {
      const { removeServer } = await import('../../src/lib/registry.js')
      await expect(removeServer('nonexistent')).rejects.toThrow('nonexistent')
    })
  })

  describe('saveRegistry', () => {
    it('persists registry to disk', async () => {
      const { saveRegistry, loadRegistry } = await import('../../src/lib/registry.js')

      const registry = {
        version: '1',
        servers: {
          foo: {
            name: 'foo',
            source: 'npm:foo',
            command: 'npx',
            enabled: { global: true, projects: ['/home/user/project'] },
            favorite: true,
            installedAt: '2026-01-01T00:00:00.000Z',
          },
        },
      }

      await saveRegistry(registry)
      const loaded = await loadRegistry()
      expect(loaded.servers['foo']!.favorite).toBe(true)
      expect(loaded.servers['foo']!.enabled.global).toBe(true)
    })
  })
})
