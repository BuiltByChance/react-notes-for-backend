# 给后端开发者的 React 复习手册

接口返回了一批工单。为什么排序后备注还属于原来的行？为什么一个请求晚到，会让详情页倒退到上一次选择？为什么 `curl` 能读到按钮，点它却没有反应？这套笔记从这些可验证的问题出发，串起 React 的组件、状态、同步和渲染模型。

示例使用 **React 19.3.1、TypeScript 和 Vite**，以 React 官方 Learn、API Reference 和 React DOM 文档为主要依据。每章都给出操作、预期现象、实现源码和自测答案。官方文档持续更新，复现实验时以仓库锁定的版本为准。[React Learn](https://react.dev/learn) · [API Reference](https://react.dev/reference/react) · [版本说明](https://react.dev/versions)

## 从一个实验开始

安装 Node.js 22.12 或更高版本。首次获取代码和安装依赖需要联网。如果已经下载了仓库，直接在项目根目录从 `npm ci` 开始。

```sh
git clone https://github.com/BuiltByChance/react-notes-for-backend.git
cd react-notes-for-backend
npm ci
npm run dev
```

打开终端显示的地址，默认是 [http://127.0.0.1:5173](http://127.0.0.1:5173/)。进入第 2 章，从 0 开始点「按快照加三次」。先猜结果是 1 还是 3，再点「按队列加三次」。这次从 1 到 4，处理函数里读到的仍是 1。对照[第 2 章的状态更新队列](docs/02-interaction.md)，可以逐项算出这两个结果。点击「阅读本章笔记」可在本地浏览正文和源码，切换章节或点「重置本章实验」可重新开始。

异步实验使用内存中的模拟服务，你可以亲自决定两个请求按什么顺序返回。第 7 章则会向本地 Node 进程发出真实 HTTP 请求。运行实验无需外部 API、数据库或账号。

## 复习路线

| 章 | 需要能解释的问题 | 实验源码 |
| --- | --- | --- |
| [01 · 从服务目录到屏幕](docs/01-rendering.md) | JSX、props、children 如何组成界面？列表反转与卸载对行内草稿分别有何影响？render 和 commit 各做了什么？ | [服务巡检](src/lessons/Rendering.tsx) |
| [02 · 事件、表单与状态快照](docs/02-interaction.md) | 连续三次更新如何计算？谁拥有表单草稿？新增和关闭工单后，列表与待办数如何同步？ | [重试计数与工单队列](src/lessons/Interaction.tsx) |
| [03 · 工单、草稿与组件身份](docs/03-state.md) | 为什么用 ID 记录选中项？如何借助 reducer、Context 和 key 控制数据归属与草稿寿命？ | [值班工作台](src/lessons/State.tsx) |
| [04 · 订阅、清理与迟到的响应](docs/04-effects.md) | ref、Effect 与事件各适用什么场景？StrictMode 如何暴露清理问题？同一接口的旧响应如何失效？ | [订阅与乱序响应](src/lessons/Effects.tsx) |
| [05 · 工单提交与异步边界](docs/05-async.md) | 表单 Action 如何呈现 pending 和可重试错误？哪个边界接管等待，哪个边界接管渲染失败？ | [提交回执与报告](src/lessons/Async.tsx) |
| [06 · 服务汇总的渲染性能](docs/06-performance.md) | 心跳会让子表重新渲染吗？如何观察引用、测量提交，或在查询期间保留旧结果？ | [请求汇总与延迟视图](src/lessons/Performance.tsx) |
| [07 · 从 HTTP 响应到 hydration](docs/07-ssr.md) | 哪些内容随 HTML 到达？何时开始响应点击？两端传入不同快照会发生什么？ | [服务端响应](server/ssr.ts) · [客户端接管](src/ssr/client.tsx) |

**第一次读**，顺着 01–04 建立渲染、状态和外部同步的概念，再做 05–07。**第二次读**，直接做[五道跨章节场景题](docs/review.md)，预测结果后运行示例。题末的故障速查表可以从线上现象反查对应知识点。

## 运行验证

```sh
npm test
npm run build
npm run preview
```

`npm test` 运行[行为测试](tests)，覆盖排序与身份、状态更新、订阅清理、请求乱序、异步边界、性能实验和 hydration。`npm run build` 先做 TypeScript 类型检查，再生成客户端产物。`npm run preview` 在本地预览构建结果，同时启用第 7 章的 SSR 处理函数。查看 StrictMode 的额外订阅日志和 Profiler 的提交记录时，请使用开发模式 `npm run dev`。

只复习单章时，可以指定测试文件。例如 `npm test -- tests/effects.test.tsx`。默认开发端口被占用时，运行 `npm run dev -- --port 5180`，把笔记中的端口替换为终端显示的值。
