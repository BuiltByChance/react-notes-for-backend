# 05 · 工单提交与异步边界

一个工单页面可以同时有三件事在进行：用户正在填写标题，工单服务正在处理提交，旁边的健康报告仍在生成。每块界面由谁显示等待、由谁处理失败，取决于异步工作在哪里发起、结果在哪里读取。

按[首页](../README.md)启动项目，在首页选第 05 章，或直接打开 `/#async`。两个模拟服务都由你点击按钮交付响应，可以在等待状态停留任意久。刷新可重做全部实验。[本章源码](../src/lessons/Async.tsx) · [交互测试](../tests/async.test.tsx)

## 1. 跟踪一份 FormData

**先预测**　将标题从“账单对账”改为“订单超时”，点“提交工单”。服务最终收到的字段是什么，界面什么时候应该增加已受理总数？

1. 提交后先停在这里。按钮显示“正在提交”并被禁用，计数仍是 0。
2. 点“返回 201”。回执变成“已受理「订单超时」。”，总数变为 1。再次提交并返回 201，总数变为 2。

```tsx
const [receipt, formAction, pending] = useActionState(submit, initialReceipt);
// 在组件内返回的 JSX 中
<form action={formAction}>
  <input name="title" value={title} onChange={event => setTitle(event.target.value)} />
  <button disabled={pending}>提交工单</button>
</form>
```

`name="title"` 决定表单数据的键。`formAction` 交给表单后，React 在提交时自动建立 Action 的 Transition 上下文，并传入 `FormData`。这里有两层签名：交给表单的函数接收表单数据，传给 `useActionState` 的 `submit(previous, data)` 还会先收到上一次完成的状态。它读取 `data.get('title')`，等待响应，再通过返回值发布新回执。异步等待期间，第三个返回值 `pending` 控制提交按钮。这个实验中的 Action 在浏览器执行，服务响应由本地 Promise 模拟。[实现中的 TicketForm](../src/lessons/Async.tsx) · [表单 Action](https://react.dev/reference/react-dom/components/form#handle-form-submission-with-an-action-prop) · [useActionState](https://react.dev/reference/react/useActionState)

## 2. 可重试的失败如何保留草稿

刷新，将标题改成“支付回调超时”，提交后点“返回 503”。回执提示重试，总数仍为 0，输入框保留原文。再次点“提交工单”，这次点“返回 201”，总数变为 1。这里无需重新输入标题，也无需重载页面。

预期内的失败属于表单交互。Action 的失败分支返回带提示的新回执，保留 `previous.accepted`；成功分支才加一。标题由单独的 `title` state 控制，因此可以留下草稿供修改。接入真实工单服务时，如果首次写入已经成功、回包却丢失，前端会把它看成一次失败。要允许用户安全重试，可以让服务端用同一个幂等键识别同一次创建请求；示例的计数只用于展示已经收到的成功回执。[工单分支与受控输入](../src/lessons/Async.tsx) · [处理 Action 错误](https://react.dev/reference/react/useActionState#handling-errors) · [受控 input](https://react.dev/reference/react-dom/components/input#controlling-an-input-with-a-state-variable)

## 3. 在渲染时读取正在生成的报告

点击“读取报告”。在你回复前，报告区域一直显示“正在生成健康报告…”。点“交付报告”，占位内容被“健康报告已就绪，3 项检查通过。”替换。工单表单在两个阶段都可用。

```tsx
function Report({ result }: { result: Promise<string> }) {
  const message = use(result);
  return <p>{message}</p>;
}
```

`requestReport` 在点击事件中创建 Promise，并保存在此次请求的 state 中。于是 React 重新尝试渲染 `Report` 时，读取的仍是同一个 Promise。它处于 pending 时，最近的 `<Suspense>` 显示 fallback；兑现时，`use(result)` 返回字符串。若在每次渲染时重新发起请求，重试渲染可能总是遇到新的 Promise。回看前一实验，工单提交有自己的 `pending`，因为 Suspense 需要子组件在渲染中挂起才会接管等待界面。[报告的请求与读取](../src/lessons/Async.tsx) · [读取 Promise](https://react.dev/reference/react/use) · [Suspense](https://react.dev/reference/react/Suspense)

## 4. 报告失败时，哪些组件仍然能工作

点“重新读取报告”（刚刷新时点“读取报告”），再点“报告生成失败”。报告区域显示“报告生成失败，请重新读取。”。此时仍可在上面提交工单。再次读取并点“交付报告”，正常报告恢复。

Promise 被拒绝后，`use` 会在渲染中抛出错误。包在报告外层的 `ReportBoundary` 通过 `getDerivedStateFromError` 切到错误界面，工单表单位于其覆盖范围以外。每次点击重新读取，父组件创建新 Promise，并用新的请求 ID 作为边界的 `key`。这样新边界从初始状态开始，旧错误也就不会遮住重试结果。开发时控制台可能同时显示 React 的错误诊断，界面上的局部恢复仍可继续验证。[边界和重试入口](../src/lessons/Async.tsx) · [Error Boundary](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary) · [用 key 重置状态](https://react.dev/learn/preserving-and-resetting-state#option-2-resetting-state-with-a-key)

## 合上笔记自测

1. 用户提交的标题应该从 Action 的第几个参数读取？第一个参数能用来做什么？
2. 工单提交失败与报告生成失败各走哪条反馈路径？
3. 仅把报告边界的错误提示清空，继续读取旧 Promise，能否恢复？

<details>
<summary>核对答案</summary>

1. 第二个参数是表单数据；第一个参数保存上一次 Action 的结果，因此可从上次成功计数继续累加。
2. 503 被映射成回执，页面回到可编辑、可提交状态。报告 Promise 被拒绝时，渲染中的 `use` 抛错，由报告的错误边界显示提示。
3. 旧 Promise 的拒绝状态已经确定，再次读取仍会失败。实验同时发起新请求并重建边界，使它能读取一份可能成功的新结果。

</details>

接着复习[服务汇总的渲染性能](06-performance.md)。
