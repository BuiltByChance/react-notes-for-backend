# 02 · 一次点击如何改变工单队列

一个重试按钮会调用三次 setter，却可能只增加一次。理解原因之后，再把相同的更新机制用于创建、筛选和关闭工单。页面中的操作都在本地完成，刷新可以恢复两张初始工单。

按[首页](../README.md)启动项目，打开示例页 `/#interaction`。上半页的 `RetryCounter` 用来观察更新队列，下半页由 `TicketQueue`、`NewTicket` 和 `TicketList` 协作。在仓库根目录运行 `npm test -- tests/interaction.test.tsx`，可以自动核对数字、提交与筛选结果。[完整源码](../src/lessons/Interaction.tsx) · [对应测试](../tests/interaction.test.tsx)

## 1. 事件处理与组件状态

React 只在事件发生时调用传给 `onClick` 的处理函数。写成 `onClick={incrementThreeTimes}` 会传入函数引用。写成 `onClick={incrementThreeTimes()}` 会在渲染时求值，本例会随即触发更新循环。`useState(0)` 为当前计数器实例保留一个跨渲染的数值，并返回请求下一次更新的 setter。

**动手**　打开页面，观察“已排队重试”为 0，“处理函数内读到”为“尚未点击”。点“按队列加三次”，第一个数变成 3。点“清零”恢复初始界面。清零这次点击只重置 `RetryCounter` 拥有的两个状态，工单仍由 `TicketQueue` 单独管理。[响应事件](https://react.dev/learn/responding-to-events) · [组件的记忆](https://react.dev/learn/state-a-components-memory)

## 2. 快照、批处理与函数式更新

每次渲染都会产生一组变量和捕获它们的事件处理函数。在处理函数里调用 setter 之后，局部变量 `retries` 仍然是该次渲染的值。React 会将同一次事件中排入的更新一起处理。传入一个值相当于请求替换，传入更新函数则让 React 用队列里前一步的结果计算下一步。

**动手**　先点“清零”，依次执行下表。处理函数调用三次 `setRetries` 之后，执行 `setObserved(retries)`，把它此时读到的值显示在页面上。

| 操作 | 处理函数内读到 | 提交后重试数 | 队列中发生的事 |
| --- | ---: | ---: | --- |
| 点“按快照加三次” | 0 | 1 | 三个 `setRetries(retries + 1)` 都请求把值设成 1 |
| 接着点“按队列加三次” | 1 | 4 | 三个 `previous => previous + 1` 依次得到 2、3、4 |
| 再点一次“按快照加三次” | 4 | 5 | 下一次独立点击使用显示 4 的那次渲染的处理函数 |

批处理解释了为什么一次点击可以合并处理多个更新。最终增加多少取决于入队的内容。更新函数只应计算返回值，发请求或记录审计日志之类的操作可以放在事件处理函数里。[state 的快照](https://react.dev/learn/state-as-a-snapshot) · [更新队列与批处理](https://react.dev/learn/queueing-a-series-of-state-updates)

## 3. 受控表单与提交

工单输入框用 `value={draft}` 显示草稿，`onChange` 将浏览器提供的文本写回 state。草稿从空字符串开始，因此整个生命周期都是受控文本框。创建按钮的可用性由 `draft.trim()` 决定。表单监听 `onSubmit`，鼠标提交和在输入框中按回车都能进入同一个处理函数。`event.preventDefault()` 阻止浏览器默认的表单导航。

**动手**　刷新，在“新工单标题”中只输入空格，按钮仍禁用。改填“索引重建”，按回车，输入框清空，下方出现“#103 索引重建 · 待处理”，共 3 张。清空来自 `setDraft('')`，可以据此检查 DOM 的值是否跟随 state。若先点过重试按钮，提交后重试数也应保留。[控制输入框](https://react.dev/reference/react-dom/components/input#controlling-an-input-with-a-state-variable) · [阻止默认行为](https://react.dev/learn/responding-to-events#preventing-default-behavior)

## 4. 不可变数组与对象

当前 state 及其嵌套对象都按只读快照处理。创建工单时 `[...previous, newTicket]` 生成新数组。关闭工单时 `map` 生成新数组，命中的记录另外生成一个新对象，其他记录沿用原引用。如果只复制外层数组再修改其中的对象，旧快照里的同一对象也会被改写。

```tsx
setTickets(previous => previous.map(ticket =>
  ticket.id === id ? { ...ticket, closed: !ticket.closed } : ticket,
))
```

**动手**　承接上一步，点“关闭 #103”。这一行变成“已关闭”，#101 仍是“待处理”，#102 仍是“已关闭”。摘要从“待处理 2 / 共 3 张”变为“待处理 1 / 共 3 张”。点“重新打开 #103”后数值恢复。对照两次列表操作，可以分别找到新增对象与替换已有对象的位置。[更新数组](https://react.dev/learn/updating-arrays-in-state) · [更新对象](https://react.dev/learn/updating-objects-in-state)

## 5. 状态提升与派生值

`NewTicket` 只拥有输入草稿。它调用父组件提供的 `onCreate(title)` 上传创建意图。`TicketQueue` 拥有工单集合，列表与摘要都从这份集合读取。摘要、筛选结果能够在渲染时算出，分别再存一份会增加每次写入必须同步的数据。

```tsx
const openTickets = tickets.filter(ticket => !ticket.closed)
const visible = openOnly ? openTickets : tickets
```

**动手**　刷新，勾选“只看待处理”，看到 #101，摘要为“待处理 1 / 共 2 张”。点“关闭 #101”，列表显示“没有符合条件的工单”，摘要变为“待处理 0 / 共 2 张”。取消勾选后 #101 和 #102 都出现，均已关闭。筛选更新的是视图条件，原始工单集合仍然保留两条记录。[在组件间共享状态](https://react.dev/learn/sharing-state-between-components) · [选择 state 结构](https://react.dev/learn/choosing-the-state-structure)

## 合上笔记自测

1. 从 5 开始，连续点击两次“按快照加三次”，最终计数是多少？最后一次处理函数内读到多少？
2. 创建表单与工单列表是兄弟组件，哪一层应该拥有工单数组？草稿是否也必须提升？
3. 把 `map` 分支里的对象展开替换成 `ticket.closed = true` 后再返回原对象，有什么风险？

<details>
<summary>核对答案</summary>

1. 最终为 7，最后一次处理函数内读到 6。两次独立点击分别使用两个快照。
2. 工单数组属于两者最近的公共父组件 `TicketQueue`。输入草稿只由表单读写，可以留在 `NewTicket`，提交时再传出标题。
3. 旧数组与新数组会共享被修改的对象。若后续实现撤销，历史快照也会显示成已关闭，按对象引用比较的子组件也可能错过更新。

</details>

返回[复习目录](../README.md)。
