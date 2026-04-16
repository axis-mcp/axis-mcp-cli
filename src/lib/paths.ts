import os from 'os'
import path from 'path'
import type { Target } from './types.js'

export function getClientConfigPath(target: Target): string {
  const home = os.homedir()
  const platform = process.platform

  switch (target) {
    case 'claude': {
      if (platform === 'darwin') {
        return path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json')
      } else if (platform === 'win32') {
        const appData = process.env['APPDATA'] ?? path.join(home, 'AppData', 'Roaming')
        return path.join(appData, 'Claude', 'claude_desktop_config.json')
      } else {
        // Linux and other Unix-like
        return path.join(home, '.config', 'Claude', 'claude_desktop_config.json')
      }
    }
    case 'cursor': {
      return path.join(home, '.cursor', 'mcp.json')
    }
    case 'windsurf': {
      return path.join(home, '.codeium', 'windsurf', 'mcp_config.json')
    }
  }
}

export function getRegistryPath(): string {
  return path.join(os.homedir(), '.axis', 'registry.json')
}

export function getCacheDir(): string {
  return path.join(os.homedir(), '.axis', 'cache')
}

export function getMcpctlDir(): string {
  return path.join(os.homedir(), '.axis')
}

export function getAuthPath(): string {
  return path.join(os.homedir(), '.axis', 'auth.json')
}
