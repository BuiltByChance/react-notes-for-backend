# 07 · 从 HTTP 响应到 hydration

值班面板的首屏数字究竟来自哪儿？在浏览器里看见「账单队列，8 项」，可能是服务器把数字写进了 HTML，也可能是 JavaScript 收到数据后才创建了节点。沿着一次 GET 和一次点击，可以分清这两个阶段。

按[首页说明](../README.md)运行 `npm ci` 和 `npm run dev`，选第 7 章，或打开 `http://127.0.0.1:5173/#ssr`。本章用两个入口展示同一份队列数据。实验目录走客户端渲染，队列详情由本地 Node 进程逐次渲染 HTML。

## 1. 在 HTTP 响应里找到首屏数据

[服务端处理函数](../server/ssr.ts)从 URL 选择一个队列，将标识传给 [QueueCard](../src/ssr/QueueCard.tsx)。React 的 `renderToString` 执行组件，产出带有名称、数量和按钮的 HTML。服务端把标识也写进容器的 `data-queue`，浏览器稍后可用它恢复相同的输入。[React 官方 · renderToString](https://react.dev/reference/react-dom/server/renderToString)

**操作**　在另一个终端发送这三个请求。Windows PowerShell 中可以把命令名写作 `curl.exe`。也可以在浏览器的 Network 面板中选择对应的 Document，查看 Response。

```sh
curl "http://127.0.0.1:5173/"
curl "http://127.0.0.1:5173/ssr/?queue=mail"
curl "http://127.0.0.1:5173/ssr/?queue=billing"
```

**核对**　第一个响应里有空的 `<div id="root"></div>`。打开首页时，[客户端入口](../src/main.tsx)调用 `createRoot` 和 `root.render` 才生成目录。后两个响应的 `ssr-root` 已经有内容，分别能找到「邮件队列」和数量 3、「账单队列」和数量 8。切换查询参数后，连终端拿到的 HTML 都随之改变。[React 官方 · createRoot](https://react.dev/reference/react-dom/client/createRoot)

## 2. 复用已有节点并接管交互

在第 7 章点「打开账单队列」。为方便逐步观察，[浏览器入口](../src/ssr/client.tsx)特意等你点「接入 React」才调用 `hydrateRoot`。普通 SSR 应用通常在客户端脚本启动时直接调用。

| 操作 | 应看到的结果 | 执行位置 |
| --- | --- | --- |
| 打开账单队列并点「处理一项」 | 数量保持 8 | 服务端 HTML 已经可见，按钮尚无 React 点击处理 |
| 点「接入 React」，再点一次「处理一项」 | 数量变成 7 | 浏览器中的 React 处理点击并更新 state |
| 查看原始响应，再刷新 | 原始 HTML 中仍是 8，刷新后也回到 8 | 每次 GET 都读取同一份服务器示例数据 |

实际项目中，若“处理一项”需要跨设备生效，事件处理函数还要提交后端命令，并在收到结果后更新界面。本例的按钮只改浏览器内存，因而刷新可以稳定重做。配套测试保存了接管前的按钮引用，再检查接管后依然是同一个 DOM 节点。[交互与节点复用测试](../tests/ssr.test.tsx) · [React 官方 · hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot)

## 3. 检验两端第一次渲染是否一致

浏览器会用相同的组件和初始输入生成预期的树，与现有 HTML 对接。服务端使用的语言、时区、时间或随机值如果悄悄换掉，首屏也可能出现差异。这个实验把错误缩小到一个 prop。[React 官方 · Hydrating server-rendered HTML](https://react.dev/reference/react-dom/client/hydrateRoot#hydrating-server-rendered-html)

**操作**　在项目根目录运行下面的命令，打开[第二个测试](../tests/ssr.test.tsx)对照输入。

```sh
npm test -- tests/ssr.test.tsx
```

**核对**　两项测试都应通过。第一项把同一账单快照传给两端，接管后可以从 8 点到 7，且没有可恢复错误。第二项故意让服务端渲染账单、客户端首次渲染邮件，断言 `onRecoverableError` 收到错误，恢复后页面显示邮件队列 3 项。同一组件的输入发生差异，足以破坏 hydration 的前提。

**定位**　遇到线上首屏数字不一致，先保存 Document 的响应，再记录客户端首次渲染使用的输入。这个例子可以在 Network 的 Response 中找 `data-queue`，并在客户端的 `hydrateRoot` 调用处查看 `queue`。若初始数据来自数据库，可把用于渲染的快照连同响应安全序列化，一并交给客户端。

## 自测

1. 终端能读到账单队列的 8，能据此判断按钮已经可以交互吗？
2. 点到 7 后刷新又看见 8，哪一层的状态丢了？
3. 如果服务器输出邮件 3 项，客户端启动时先从本地偏好读到账单 8 项，应怎样安排首次渲染？

<details>
<summary>展开参考答案</summary>

1. 只能确认服务端已把快照写进响应。用「接入 React」前后的两次点击，可以单独验证事件处理是否生效。
2. 本次点击保存在浏览器组件的 state；下一次 GET 会重新从服务端初始值开始。需要持久化时要把操作交给后端。
3. 客户端第一次使用响应中邮件队列的快照完成接管。之后再读取偏好并发起一次正常更新，或让服务器在生成 HTML 前就取得相同偏好。

</details>
