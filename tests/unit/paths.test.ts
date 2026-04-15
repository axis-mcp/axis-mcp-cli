import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import os from 'os'

// We need to mock os.homedir and process.platform before importing paths
describe('paths', () => {
  const originalHomedir = os.homedir
  const originalPlatform = process.platform

  afterEach(() => {
    vi.restoreAllMocks()
    Object.defineProperty(process, 'platform', { value: originalPlatform, writable: true })
  })

  function setPlatform(platform: string) {
    Object.defineProperty(process, 'platform', { value: platform, writable: true })
  }

  describe('getClientConfigPath', () => {
    it('returns correct macOS Claude path', async () => {
      setPlatform('darwin')
      vi.spyOn(os, 'homedir').mockReturnValue('/Users/testuser')

      // Dynamic import to get fresh module with mocked values
      const { getClientConfigPath } = await import('../../src/lib/paths.js')
      const result = getClientConfigPath('claude')
      expect(result).toBe(
        '/Users/testuser/Library/Application Support/Claude/claude_desktop_config.json'
      )
    })

    it('returns correct Linux Claude path', async () => {
      setPlatform('linux')
      vi.spyOn(os, 'homedir').mockReturnValue('/home/testuser')

      const { getClientConfigPath } = await import('../../src/lib/paths.js')
      const result = getClientConfigPath('claude')
      expect(result).toBe('/home/testuser/.config/Claude/claude_desktop_config.json')
    })

    it('returns correct Windows Claude path using APPDATA', async () => {
      setPlatform('win32')
      vi.spyOn(os, 'homedir').mockReturnValue('C:\\Users\\testuser')
      process.env['APPDATA'] = 'C:\\Users\\testuser\\AppData\\Roaming'

      const { getClientConfigPath } = await import('../../src/lib/paths.js')
      const result = getClientConfigPath('claude')
      // Normalize separators for cross-platform test comparison
      const normalized = result.replace(/\\/g, '/')
      expect(normalized).toContain('AppData/Roaming')
      expect(normalized).toContain('Claude/claude_desktop_config.json')
    })

    it('returns correct Cursor path', async () => {
      vi.spyOn(os, 'homedir').mockReturnValue('/home/testuser')

      const { getClientConfigPath } = await import('../../src/lib/paths.js')
      const result = getClientConfigPath('cursor')
      expect(result).toContain('.cursor')
      expect(result).toContain('mcp.json')
    })

    it('returns correct Windsurf path', async () => {
      vi.spyOn(os, 'homedir').mockReturnValue('/home/testuser')

      const { getClientConfigPath } = await import('../../src/lib/paths.js')
      const result = getClientConfigPath('windsurf')
      expect(result).toContain('.codeium')
      expect(result).toContain('windsurf')
      expect(result).toContain('mcp_config.json')
    })
  })

  describe('getRegistryPath', () => {
    it('returns path under home directory', async () => {
      vi.spyOn(os, 'homedir').mockReturnValue('/home/testuser')
      const { getRegistryPath } = await import('../../src/lib/paths.js')
      const result = getRegistryPath()
      expect(result).toContain('.axis')
      expect(result).toContain('registry.json')
    })
  })

  describe('getCacheDir', () => {
    it('returns cache path under .axis', async () => {
      vi.spyOn(os, 'homedir').mockReturnValue('/home/testuser')
      const { getCacheDir } = await import('../../src/lib/paths.js')
      const result = getCacheDir()
      expect(result).toContain('.axis')
      expect(result).toContain('cache')
    })
  })
})
