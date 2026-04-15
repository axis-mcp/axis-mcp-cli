import chalk from 'chalk'
import Table from 'cli-table3'
import ora from 'ora'

export function success(msg: string): void {
  console.log(chalk.green('ok') + ' ' + msg)
}

export function error(msg: string): void {
  console.error(chalk.red('error') + ' ' + msg)
}

export function warn(msg: string): void {
  console.warn(chalk.yellow('warn') + ' ' + msg)
}

export function info(msg: string): void {
  console.log(chalk.blue('info') + ' ' + msg)
}

export function dim(msg: string): void {
  console.log(chalk.dim(msg))
}

export function bold(msg: string): string {
  return chalk.bold(msg)
}

export function table(headers: string[], rows: string[][]): void {
  const t = new Table({
    head: headers.map(h => chalk.cyan(h)),
    style: { head: [], border: [] },
  })
  for (const row of rows) {
    t.push(row)
  }
  console.log(t.toString())
}

export function spinner(msg: string) {
  return ora(msg)
}

export function printJson(data: unknown): void {
  console.log(JSON.stringify(data, null, 2))
}
