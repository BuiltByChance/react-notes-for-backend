# 03 · 工单、草稿与组件身份

值班台需要让队列和详情读取同一张工单，还要决定切换工单时怎样处理未提交的草稿。先确定哪一层拥有工单数据，再决定一份编辑状态应该活多久。

在仓库根目录运行 `npm ci`、`npm run dev`，打开终端给出的地址，在首页选择第 3 章，也可以在该地址后加 `/#state`。下列实验均可刷新页面回到起点。 [完整组件](../src/lessons/State.tsx) · [行为测试](../tests/state.test.tsx)

## 1. 用 ID 表示选择，渲染时计算详情

假设数据库里有两张工单，而页面保存了列表、选中工单的副本和待处理总数。一次关闭操作就有三个地方需要写。实验只保存 `tickets` 和 `selectedId`。工单用一个 `status` 字段表达互斥的业务阶段。详情和总数分别像按主键查询和带条件的计数。

```tsx
const ticket = tickets.find(item => item.id === selectedId)
const openCount = tickets.filter(item => item.status === 'open').length
```

**动手**　刷新后选中 T-41，待处理数为 2。点「关闭当前工单」，队列和详情同时显示「已关闭」，待处理数为 1。切到 T-42，详情显示「待处理」，总数仍是 1。再选 T-41 并点「重新打开工单」，总数回到 2。查看源码会发现，页面上显示的总数由本次渲染的 `tickets` 直接算出。 [官方文档 · Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)

## 2. 用 action 表达发生了什么，用 reducer 决定状态如何变化

点击详情按钮会派发带工单 ID 的 `statusChanged`。React 调用纯函数 `boardReducer(board, action)`，它创建新的外层对象和数组，只替换目标工单。可以给这个函数传入内存中的旧状态和动作来推演结果。根据旧状态计算下一个整数 ID 仍然是纯计算。若要使用随机 ID，事件处理函数可以先生成 ID，再随 action 一起传入。网络写入也应交给事件处理或数据访问层。

**动手**　从初始状态先选 T-42，再关闭它。队列中只有 T-42 显示「已关闭」，再次选中 T-41 仍能点「关闭当前工单」。在 reducer 的两个分支里，`selected` 只更换 ID，`statusChanged` 根据动作里的 ID 匹配工单。两个事件处理函数都不用知道如何复制整棵状态。 [官方文档 · Extracting State Logic into a Reducer](https://react.dev/learn/extracting-state-logic-into-a-reducer)

## 3. 用 Context 将一次更新传给队列与详情

`State` 调用一次 `useReducer`，把 `board`、`dispatch` 分别放进两个 Context。队列和详情从最近的对应 Provider 读取值。这个范围由组件树决定，可以把它理解为限定在一个界面子树内的依赖注入。

**动手**　从 T-41 详情关闭工单，观察同级的「值班队列」更新。再在队列选择 T-42，观察详情变为「T-42 · 支付回调积压 · 待处理」。打开源码，`<TicketList />` 和 `<TicketDetail />` 均没有业务 props。前者监听的 `board` 与后者派发动作更新的是同一个 Provider 中的数据。若在这两个组件里各自调用 `useReducer`，就会产生两份独立的队列。 [官方文档 · Scaling Up with Reducer and Context](https://react.dev/learn/scaling-up-with-reducer-and-context)

## 4. 用组件身份控制草稿何时销毁

两个输入框都调用相同的 `Draft` 组件，各自持有一份本地 state。React 用组件在父节点下的位置以及类型识别一份状态。显式的 `key` 让业务 ID 参与这个判断。给组件传普通的 `ticketId` prop 会更新标签，单凭这个变化无法重置它的本地状态。

```tsx
<Draft label="沿用草稿" ticketId={ticket.id} />
<Draft key={ticket.id} label="按工单重置" ticketId={ticket.id} />
```

| 从初始 T-41 开始 | 沿用草稿 | 按工单重置 |
| --- | --- | --- |
| 两栏都输入「检查网关」 | 检查网关 | 检查网关 |
| 关闭 T-41，保持选中 | 检查网关 | 检查网关 |
| 切换到 T-42 | 检查网关 | 空 |
| 再切回 T-41 | 检查网关 | 空 |

切回 T-41 时输入框为空，因为原组件已经卸载，重新使用相同的 key 会创建新实例。若产品希望每张工单各自保留草稿，可以把 `draftByTicketId` 放在切换时继续存在的父组件中。 [官方文档 · Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state)

## 合上笔记后回答

1. 关闭 T-41 需要派发几个 action 来刷新列表、详情、计数？
2. 为什么相邻的两个草稿输入框都叫 `Draft` 却能输入不同文字？
3. 业务要支持“切回来继续编辑”，应该把草稿状态放在哪里？

<details>
<summary>核对答案</summary>

1. 一次 `statusChanged` 即可。详情和计数从同一份新列表计算，Context 把更新交给订阅它的视图。
2. 它们占据父节点下不同的位置，React 为每一个保留独立的 Hook 状态。
3. 把草稿按工单 ID 存到继续挂载的父组件中，选中工单决定读写哪个条目。若还要跨刷新保留，需要额外的持久化机制。

</details>
