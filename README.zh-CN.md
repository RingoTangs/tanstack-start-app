# TanStack Start App

[English](./README.md) | 简体中文

轻量 React 模板，提供文件路由、服务端渲染和可直接启动的 Node.js 生产服务。

## 特性

- TanStack Start、Router 与 Query 集成，支持请求级缓存隔离及 SSR 水合
- Tailwind CSS、跟随系统的主题与可复用的 Button
- TypeScript、ESLint、Prettier、Vitest 和生产冒烟测试

## 快速开始

推荐使用 [`.nvmrc`](./.nvmrc) 指定的 Node.js 版本和 pnpm **10.24.0**。Node.js 兼容范围见 [package.json](./package.json)。

```sh
pnpm install
pnpm dev
```

访问 <http://localhost:3000>。开发与本地预览默认使用 3000 端口。

## 使用模板

1. 点击 **Use this template** 创建仓库，克隆自己的副本。
2. 修改 package.json 中的名称、描述、作者、主页、仓库和问题反馈地址。检查许可证并保留适用的版权声明。
3. 在 `src/routes/__root.tsx` 设置标题和语言，在 `src/styles/theme.css` 修改品牌色。
4. 替换首页，移除不需要的示例路由、链接和对应测试。同步更新冒烟测试。
5. 执行 `pnpm build` 生成路由树，再运行 `pnpm check` 和 `pnpm test:smoke`。将路由树与路由改动一起提交。

## 项目结构

- 基础控件放在 `src/components/ui/`，应用级共享组件放在 `src/components/`。页面私有组件就近定义，按实际复用需求新增分类目录。
- 共享组件文件使用 PascalCase 命名和具名导出，测试文件与组件放在一起。
- 路由状态组件使用 `Route` 前缀（如 `RoutePending`），页面组件使用 `Page` 后缀（如 `HomePage`）。路由文件名遵循 TanStack Router 约定。
- `src/routes` 存放文件路由，路由测试放在此目录以外。
- 页面专用的 Server Function 和查询配置放在路由文件中，多个路由需要复用时再提取。
- `src/context.ts` 和 `src/router.tsx` 创建 Query 客户端和路由。
- `src/styles` 存放 Tailwind 和主题变量，根目录下的 `test/` 存放共享测试初始化逻辑和辅助工具。

`@/*` 映射至 `src/*`。TypeScript 继承 `@ringotangs/tsconfig/react`。如需替换，先用 `pnpm exec tsc --showConfig` 查看生效配置，将需要的编译选项迁入 tsconfig.json，再移除预设包。

## 常用命令

| 命令                              | 用途                               |
| --------------------------------- | ---------------------------------- |
| `pnpm dev`                        | 启动 Vite                          |
| `pnpm build`                      | 构建客户端与 Nitro 服务            |
| `pnpm preview`                    | 本地预览构建结果                   |
| `pnpm start`                      | 启动构建后的 Node.js 服务          |
| `pnpm lint` / `pnpm lint:fix`     | 检查或修复 ESLint 问题             |
| `pnpm format` / `pnpm format:fix` | 检查或应用 Prettier 格式           |
| `pnpm typecheck`                  | 检查 TypeScript 类型               |
| `pnpm test`                       | 运行 Vitest                        |
| `pnpm check`                      | 依次执行代码、格式、类型检查和测试 |
| `pnpm check:fix`                  | 仅修复代码和格式问题               |
| `pnpm test:smoke`                 | 使用临时端口验证生产构建           |

## 环境变量

无需配置即可启动。本地变量放在 `.env.local`，仅在 `.env.example` 提交占位示例。`VITE_*` 变量视为公开信息。密钥仅在服务端代码中读取，避免通过加载器或接口返回浏览器。

## 路由

- `/` 演示计数器和主题选择。
- `/pending` 等待加载器执行两秒。从首页点击进入，约 150 毫秒后显示全局加载状态，一旦显示至少保留 300 毫秒。
- `/streaming` 将两个 Promise 交给独立的 Await 边界。在浏览器刷新，观察页面外壳、概览和动态分批返回。客户端导航则展示浏览器内的渐进渲染。

两个时序示例的链接均关闭预加载。修改路由后运行开发或构建命令，勿手动编辑 `src/routeTree.gen.ts`。

## 数据获取

[`/query` 示例](./src/routes/query.tsx)使用 GET Server Function 返回时间戳和请求 ID。加载器通过共享的 `queryOptions` 调用 `queryClient.query`，组件通过 `useSuspenseQuery` 读取同一份缓存。路由集成负责将服务端数据水合到浏览器。每个 SSR 请求使用独立的 QueryClient。

Router 在用户表现出导航意图时预加载。Query 在 30 秒新鲜期内复用 SSR 或预加载的数据，不会定时轮询。缓存过期后，再次进入此路由会等待新数据。Refresh 立即重新获取数据。Invalidate cache 将缓存标记为过期，并重新获取活跃查询的数据。示例无需外部 API。

## 主题

`@ringotangs/react-theme` 在首次绘制前应用已保存的偏好。默认跟随系统，显式选择保存在 localStorage 的 `theme` 键，根元素通过 `dark` 类切换暗色模式。替换主题包时同步更新文档头脚本、Provider、首页选择器及测试包装组件。

## 测试

Vitest 默认使用 Node 环境。DOM 测试文件首行添加 `// @vitest-environment jsdom`。单元测试与被测模块就近放置，路由测试放在 `src/routes` 之外。[DOM 测试初始化文件](./test/setup-dom.ts)注册 jest-dom 断言，并在测试后清理挂载的组件。可通过 `pnpm test src/components/ui/Button.spec.tsx` 运行单个文件。

路由测试使用可控的 Query 数据源。冒烟测试启动真实服务，验证 SSR 页面、HTTP 404 和分块返回顺序。请先构建再执行。

## 部署

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test:smoke
pnpm start
```

部署完整的 `.output` 目录，在其上级目录运行 `node .output/server/index.mjs`。通过运行环境配置 `HOST` 和 `PORT`。使用反向代理时，为流式响应关闭代理缓冲。

## 许可证

[MIT](./LICENSE)
