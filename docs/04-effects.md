# 04 · 订阅、清理与迟到的响应

日志输入框、消息订阅和正在等待的请求各有不同的生命周期。本章通过浏览器里的本地模拟服务控制每一次推送和返回，便于把界面的当前状态同外部系统中已经发生的事情区分开。

在仓库根目录运行 `npm ci`、`npm run dev`，在首页选择第 4 章，或给终端显示的地址加上 `/#effects`。每个实验从刷新后的页面开始。 [完整组件](../src/lessons/Effects.tsx) · [行为测试](../tests/effects.test.tsx)

## 1. 用 ref 定位已经提交的 DOM 节点

「聚焦筛选框」是用户发起的一次命令。`useRef<HTMLInputElement>(null)` 建立一个跨渲染保留的容器，React 提交输入框时把 DOM 节点写进 `current`，移除节点时将它清空。事件处理函数通过 `focus()` 调用浏览器能力。改变 `ref.current` 不会触发重新渲染，需要立即显示的数据适合放入 state。 [官方文档 · useRef](https://react.dev/reference/react/useRef)

**动手**　在「日志关键词」输入 `504`。点「聚焦筛选框」，再用键盘按 End 并输入 `!`。字段显示 `504!`，点击按钮后键盘输入仍然进入该字段。源码中直接调用的是 `inputRef.current?.focus()`。

## 2. 依赖决定何时换订阅，清理负责解绑

浏览器的 `EventTarget` 在这里充当进程内的消息总线。每次点击「推送」向指定频道发布一个事件。面板提交后，Effect 注册回调。频道改变时，React 先运行上一次的清理函数，再运行新的注册逻辑。清理函数闭包里保留了旧频道和旧回调的引用，能够准确解绑。卸载时也会执行清理。 [官方文档 · useEffect](https://react.dev/reference/react/useEffect)

以下是 `useDeliveryCount` 中的订阅逻辑，略去了记录订阅变化的两行日志。

```tsx
useEffect(() => {
  function receive() {
    setCount(previous => previous + 1)
  }
  bus.addEventListener(service, receive)
  return () => bus.removeEventListener(service, receive)
}, [bus, service]) // 完整版本还读取了面板名 panel，因此也将它列入依赖
```

依赖数组列出 Effect 内读取的响应式值，React 用 `Object.is` 与上次逐项比较。计数通过函数式更新得到，因此收到新事件时可以继续使用现有订阅。源码用 `useState` 的初始化函数创建总线，使同一次挂载期间的 `bus` 引用保持稳定。 [官方文档 · Specifying reactive dependencies](https://react.dev/reference/react/useEffect#specifying-reactive-dependencies)

| 从初始两个面板都监听「订单」开始 | 主面板累计 | 副面板累计 |
| --- | ---: | ---: |
| 推送一条订单消息 | 1 | 1 |
| 把「主面板频道」改为支付，再推送订单消息 | 1 | 2 |
| 推送支付消息 | 2 | 2 |

第二行可以检测遗留监听器。若旧订单回调仍在，主面板也会增加一次。

## 3. 用 StrictMode 验证挂载与清理对称

**动手**　使用 `npm run dev`，打开浏览器开发者工具的控制台，启用 Debug/Verbose 日志，刷新页面。根节点启用了 `StrictMode`。只看「主面板 订单」的记录，能依次看到「订阅、退订、订阅」。此时推送一条订单消息，主面板累计变成 1。若忘记清理，开发期额外的 setup → cleanup → setup 检查会使一次消息有机会被消费两次。这个额外检查发生在开发环境。 [官方文档 · StrictMode](https://react.dev/reference/react/StrictMode)

## 4. 自定义 Hook 复用订阅行为，每次调用有自己的状态

`Monitor` 在函数顶部调用 `useDeliveryCount(bus, service, panel)`。两个面板各自获得计数和清理函数。调用 `useState`、`useEffect` 和此类自定义 Hook 时，让它们在函数组件或自定义 Hook 顶层按固定顺序调用，位于提前返回之前。渲染时按条件挂载一个完整的子组件，就能安全地按需开始或停止该组件里的订阅。 [官方文档 · Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks) · [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)

**动手**　刷新后推送一条订单消息，两边均为 1。点「卸载副面板」，再推送一条订单消息，主面板为 2。点「挂载副面板」，副面板从 0 开始。再推送一条，读数分别是 3 和 1。查看源码可见条件表达式包住 `<Monitor />`，`Monitor` 内部每次渲染都调用同一套 Hook。

## 5. 用可控的 Promise 验证异步乱序

当值班人员先查订单延迟、再查支付延迟时，界面应该展示最后一次选择。点击查询会创建一个 Promise 并分配请求编号。每次选择改变，Effect 开始等待当前请求。点击「返回」才会让对应的 Promise 完成，所以实验可以精确安排顺序。 [官方文档 · Fetching data with Effects](https://react.dev/reference/react/useEffect#fetching-data-with-effects)

| 操作 | 队列里的请求 | 当前查询 |
| --- | --- | --- |
| 点「查询订单」，随后点「查询支付」 | #1 订单、#2 支付 | 等待支付响应 |
| 点「返回 #2 支付」 | #1 订单 | 支付 86 ms |
| 点「返回 #1 订单」 | 队列为空 | 支付 86 ms |

这个实验里，请求由用户事件创建，Effect 管理“哪次请求有权更新当前视图”。每一次 Effect 调用创建独立的局部变量 `ignore`。选择从 #1 变为 #2 时，#1 的清理函数把它自己的 `ignore` 设为 `true`。因此迟到的 #1 确实完成了，但它的完成回调会跳过 `setResult`。渲染时还会核对结果的请求 ID，保证等待新响应期间显示正确的等待提示。若每次启动新请求都覆盖同一份全局布尔值，旧请求也可能读到新请求的有效状态。

## 合上笔记后回答

1. 从「订单」改订「支付」后，再推送一条订单消息，哪个回调仍应收到？
2. 如果关闭开发服务器的 StrictMode 检查，能否解决重复订阅的根因？
3. 两个请求查的是同一个服务，还需要区分它们吗？怎样在界面上复现？

<details>
<summary>核对答案</summary>

1. 仍订阅订单的副面板。主面板的上一次清理函数移除旧回调，然后它订阅支付。
2. 不能。换频道、卸载、重新挂载都需要释放旧监听器。正确修复是让 setup 注册的资源都有配对的 cleanup。
3. 需要。刷新后连点两次「查询订单」，先返回 #1，界面应继续显示「等待订单响应」。再返回 #2，才显示「订单 42 ms」。服务名称相同，请求身份仍然不同。

</details>
