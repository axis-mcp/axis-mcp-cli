import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { spawnSync } from 'child_process'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { randomUUID } from 'crypto'

// Path to built CLI entry point
const CLI_PATH = path.resolve(import.meta.dirname ?? __dirname, '../../dist/index.js')

function runCli(args: string[], env?: Record<string, string>): {
  stdout: string
  stderr: string
  exitCode: number
} {
  const result = spawnSync('node', [CLI_PATH, ...args], {
    encoding: 'utf-8',
    env: { ...process.env, ...env },
    timeout: 15000,
  })
  return {
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    exitCode: result.status ?? 1,
  }
}

let tmpDir: string

beforeEach(async () => {
  tmpDir = path.join(os.tmpdir(), `axis-int-test-${randomUUID()}`)
  await fs.mkdir(tmpDir, { recursive: true })
})

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true })
})

describe('CLI integration', () => {
  it('axis --help exits 0', () => {
    const { exitCode, stdout } = runCli(['--help'])
    expect(exitCode).toBe(0)
    expect(stdout).toContain('axis')
  })

  it('axis --version exits 0', () => {
    const { exitCode, stdout } = runCli(['--version'])
    expect(exitCode).toBe(0)
    expect(stdout.trim()).toMatch(/\d+\.\d+\.\d+/)
  })

  it('axis list on empty registry exits 0', () => {
    const { exitCode } = runCli(['list'], { HOME: tmpDir })
    expect(exitCode).toBe(0)
  })

  it('axis list --json returns valid JSON array', () => {
    const { exitCode, stdout } = runCli(['list', '--json'], { HOME: tmpDir })
    expect(exitCode).toBe(0)
    const parsed = JSON.parse(stdout)
    expect(Array.isArray(parsed)).toBe(true)
  })

  it('axis add then list shows the server', () => {
    const addResult = runCli(
      ['add', 'npm:my-test-pkg', '--name', 'my-server', '--command', 'npx'],
      { HOME: tmpDir }
    )
    expect(addResult.exitCode).toBe(0)

    const listResult = runCli(['list', '--json'], { HOME: tmpDir })
    expect(listResult.exitCode).toBe(0)
    const servers = JSON.parse(listResult.stdout) as Array<{ name: string }>
    const found = servers.find(s => s.name === 'my-server')
    expect(found).toBeDefined()
  })

  it('axis remove removes a server', () => {
    runCli(['add', 'npm:pkg', '--name', 'del-me', '--command', 'npx'], { HOME: tmpDir })
    const removeResult = runCli(['remove', 'del-me'], { HOME: tmpDir })
    expect(removeResult.exitCode).toBe(0)

    const listResult = runCli(['list', '--json'], { HOME: tmpDir })
    const servers = JSON.parse(listResult.stdout) as Array<{ name: string }>
    expect(servers.find(s => s.name === 'del-me')).toBeUndefined()
  })

  it('axis remove nonexistent server exits 1', () => {
    const { exitCode, stderr } = runCli(['remove', 'does-not-exist'], { HOME: tmpDir })
    expect(exitCode).toBe(1)
    expect(stderr).toContain('does-not-exist')
  })

  it('axis status exits 0', () => {
    const { exitCode } = runCli(['status'], { HOME: tmpDir })
    expect(exitCode).toBe(0)
  })

  it('axis status --json returns array', () => {
    const { exitCode, stdout } = runCli(['status', '--json'], { HOME: tmpDir })
    expect(exitCode).toBe(0)
    const parsed = JSON.parse(stdout)
    expect(Array.isArray(parsed)).toBe(true)
  })

  it('axis export outputs JSON', () => {
    const { exitCode, stdout } = runCli(['export'], { HOME: tmpDir })
    expect(exitCode).toBe(0)
    const parsed = JSON.parse(stdout)
    expect(parsed).toHaveProperty('version')
    expect(parsed).toHaveProperty('servers')
  })

  it('axis export to file then import', async () => {
    // Add a server
    runCli(['add', 'npm:my-pkg', '--name', 'export-server', '--command', 'npx'], { HOME: tmpDir })

    const exportFile = path.join(tmpDir, 'export.json')
    runCli(['export', '--output', exportFile], { HOME: tmpDir })

    // Import into a different home
    const tmpDir2 = path.join(os.tmpdir(), `axis-int-test-${randomUUID()}`)
    await fs.mkdir(tmpDir2, { recursive: true })

    try {
      const importResult = runCli(['import', exportFile], { HOME: tmpDir2 })
      expect(importResult.exitCode).toBe(0)

      const listResult = runCli(['list', '--json'], { HOME: tmpDir2 })
      const servers = JSON.parse(listResult.stdout) as Array<{ name: string }>
      expect(servers.find(s => s.name === 'export-server')).toBeDefined()
    } finally {
      await fs.rm(tmpDir2, { recursive: true, force: true })
    }
  })

  it('axis favorite marks server as favorite', () => {
    runCli(['add', 'npm:fav-pkg', '--name', 'fav-server', '--command', 'npx'], { HOME: tmpDir })
    const favResult = runCli(['favorite', 'fav-server'], { HOME: tmpDir })
    expect(favResult.exitCode).toBe(0)

    const listResult = runCli(['list', '--json'], { HOME: tmpDir })
    const servers = JSON.parse(listResult.stdout) as Array<{ name: string; favorite: boolean }>
    const server = servers.find(s => s.name === 'fav-server')
    expect(server?.favorite).toBe(true)
  })

  it('axis enable --dry-run exits 0 and shows plan', () => {
    runCli(['add', 'npm:pkg', '--name', 'dry-server', '--command', 'npx'], { HOME: tmpDir })
    const { exitCode, stdout } = runCli(
      ['enable', 'dry-server', '--target', 'claude', '--dry-run'],
      { HOME: tmpDir }
    )
    expect(exitCode).toBe(0)
    expect(stdout.toLowerCase()).toContain('dry run')
  })
})
