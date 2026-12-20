# TanStack Start App

English | [简体中文](./README.zh-CN.md)

A lightweight React starter with file-based routing, server rendering and a Node.js production server.

## Features

- TanStack Start, Router and Query with request-scoped caches and SSR hydration
- Tailwind CSS, system-aware themes and a reusable Button
- TypeScript, ESLint, Prettier, Vitest and production smoke tests

## Quick start

Use the Node.js version in [`.nvmrc`](./.nvmrc) and pnpm **10.24.0**. See [package.json](./package.json) for the compatible Node.js range.

```sh
pnpm install
pnpm dev
```

Open <http://localhost:3000>. Development and local preview both default to port 3000.

<!-- examples:start -->

## Start with a blank app

Run after installing dependencies in a fresh copy, before editing examples. Stop the dev server first.

```sh
pnpm clean:examples --dry-run
pnpm clean:examples
```

This replaces Home with Hello World, removes three example routes, their tests, example documentation and the cleanup workflow, regenerates routes and validates the app. The command removes itself on success. Commit the result before continuing.

### Template maintainers

The blank template CI job runs only in the original repository. In a derived project, skip the fingerprint update.

After editing example routes, tests, the cleanup workflow or marked README sections, review the changes first. Updating fingerprints approves the current example content for deletion during future cleanups.

```sh
pnpm clean:examples --update-fingerprints
pnpm clean:examples --dry-run
pnpm check
```

Review the diff and commit the updated fingerprints together with the example changes.

<!-- examples:end -->

## Using this template

1. Create a repository with **Use this template**, then clone your copy.
2. Update the name, description, author, homepage, repository and issue tracker in package.json. Review the license and retain applicable copyright notices.
3. Set the title and language in `src/routes/__root.tsx` and brand colors in `src/styles/theme.css`.
4. Build your home page in `src/routes/index.tsx`.
5. Run `pnpm build` to regenerate the route tree, then `pnpm check` and `pnpm test:smoke`. Commit the generated tree with your routes.

## Project structure

- Keep reusable UI controls in `src/components/ui/` and shared application components in `src/components/`. Define page-specific components alongside their page. Add subdirectories as reuse patterns emerge.
- Use PascalCase filenames and named exports for shared components. Keep tests beside the components they cover.
- Prefix route state components with `Route` (e.g. `RoutePending`) and suffix page components with `Page` (e.g. `HomePage`). Keep route filenames consistent with TanStack Router conventions.
- `src/routes` contains file routes. Keep route tests outside this directory.
- Keep page-specific server functions and query options in the route file. Extract them when multiple routes need them.
- `src/context.ts` and `src/router.tsx` create the Query client and router.
- `src/styles` holds Tailwind and theme tokens. The root `test/` directory holds shared test setup and helpers.

The `@/*` alias resolves to `src/*`. TypeScript extends `@ringotangs/tsconfig/react`. To replace it, review `pnpm exec tsc --showConfig`, move the required compiler options into tsconfig.json and remove the preset.

## Commands

| Command                           | Purpose                                              |
| --------------------------------- | ---------------------------------------------------- |
| `pnpm dev`                        | Start Vite                                           |
| `pnpm build`                      | Build client and Nitro server                        |
| `pnpm preview`                    | Preview a local build                                |
| `pnpm start`                      | Run the built Node.js server                         |
| `pnpm lint` / `pnpm lint:fix`     | Check or fix ESLint findings                         |
| `pnpm format` / `pnpm format:fix` | Check or apply Prettier formatting                   |
| `pnpm typecheck`                  | Check TypeScript                                     |
| `pnpm test`                       | Run Vitest                                           |
| `pnpm check`                      | Run lint, formatting checks, type checking and tests |
| `pnpm check:fix`                  | Apply lint and formatting fixes only                 |
| `pnpm test:smoke`                 | Exercise a production build on a temporary port      |

## Environment variables

No environment variables are required. Keep local values in `.env.local`. Commit only placeholders in `.env.example`. Treat `VITE_*` values as public. Read secrets only in server code and keep them out of loader results and browser responses.

## Routing and data fetching

Run development or build after changing routes. Never edit `src/routeTree.gen.ts` manually. Each SSR request gets its own QueryClient with a 30-second freshness window.

<!-- examples:start -->

### Example routes

- `/` demonstrates local state and theme selection.
- `/pending` waits two seconds for its loader. Navigate from Home to see the global pending UI after 150 ms, visible for at least 300 ms once shown.
- `/streaming` returns two promises to independent Await boundaries. Reload in a browser to see the shell, overview and activity arrive progressively. Client navigation demonstrates progressive rendering in the browser.

## Data fetching

Open [the `/query` example](./src/routes/query.tsx) to see a GET Server Function return a timestamp and request ID. The loader calls `queryClient.query` with shared `queryOptions`. The component reads the same cache via `useSuspenseQuery`. The router integration hydrates server data in the browser. Each SSR request gets its own QueryClient.

Router preloads on navigation intent. Query reuses fresh data from SSR or preloading for 30 seconds without polling. Once stale, the next navigation to this route waits for fresh data. Refresh refetches immediately. Invalidate cache marks the query stale and refetches active observers. Neither action requires an external API.

<!-- examples:end -->

## Theme

`@ringotangs/react-theme` applies the stored preference before paint. The default is System. Explicit choices use localStorage key `theme` and the root `dark` class. To replace the package, update the head script, provider, theme controls and test wrapper together.

## Testing

Vitest runs in Node by default. Add `// @vitest-environment jsdom` above DOM tests. Keep unit tests beside the modules they cover and route tests outside `src/routes`. [DOM test setup](./test/setup-dom.ts) registers jest-dom matchers and cleans up mounted components. Run one file with `pnpm test src/components/ui/Button.spec.tsx`.

After building, run smoke tests to verify home page HTML and HTTP 404 on the production server.

## Deployment

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test:smoke
pnpm start
```

Deploy the entire `.output` directory. From its parent run `node .output/server/index.mjs` with Node.js. Configure `HOST` and `PORT` in the runtime environment. Disable proxy buffering for streaming responses.

## License

[MIT](./LICENSE)
