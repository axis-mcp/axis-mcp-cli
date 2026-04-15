# Contributing to axis

Thank you for your interest in contributing.

## Getting started

```
git clone https://github.com/axis-mcp/axis
cd axis
npm install
npm run build
```

## Running tests

```
npm test              # run all tests once
npm run test:watch    # watch mode
npm run test:coverage # coverage report
```

All tests must pass before opening a pull request.

## Code style

- TypeScript strict mode, no `any`
- ESM only (`import`/`export`, `.js` extensions on all local imports)
- No emojis in output strings, comments, or documentation
- Error messages must be actionable (tell the user what to do next)

## Adding a server to the community index

Edit `index.json` and add an entry:

```json
{
  "name": "my-server",
  "source": "npm:my-server-package",
  "command": "npx",
  "args": ["-y", "my-server-package"],
  "description": "What this server does",
  "tags": ["category"],
  "stars": 0
}
```

Open a pull request with the change. The CI will validate that `index.json` is valid JSON.

## Adding a new command

1. Create `src/commands/<name>.ts`
2. Export `register<Name>(program: Command): void`
3. Import and call it in `src/index.ts`
4. Add unit tests in `tests/unit/` and integration tests in `tests/integration/cli.test.ts`

## Pull request checklist

- Tests pass (`npm test`)
- Type check passes (`npx tsc --noEmit`)
- New code has test coverage
- Error messages are actionable
- No emojis
