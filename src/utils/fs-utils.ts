import fs from 'fs/promises'
import path from 'path'

export async function atomicWrite(filePath: string, content: string): Promise<void> {
  const tmpPath = `${filePath}.tmp`
  await fs.writeFile(tmpPath, content, { encoding: 'utf-8', mode: 0o600 })
  try {
    await fs.rename(tmpPath, filePath)
  } catch (err) {
    // Clean up the orphaned temp file before re-throwing
    await fs.unlink(tmpPath).catch(() => undefined)
    throw err
  }
}

export async function backupFile(filePath: string): Promise<string> {
  const backupPath = `${filePath}.backup-${Date.now()}`
  await fs.copyFile(filePath, backupPath)
  return backupPath
}

export async function ensureDir(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true, mode: 0o700 })
}

export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath)
    return true
  } catch {
    return false
  }
}

export async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const content = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(content) as T
  } catch {
    return null
  }
}

export async function writeJsonFile(filePath: string, data: unknown): Promise<void> {
  await ensureDir(path.dirname(filePath))
  await atomicWrite(filePath, JSON.stringify(data, null, 2))
}
