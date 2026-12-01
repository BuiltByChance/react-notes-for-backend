# 01 · 从服务目录到屏幕

假设接口返回三条服务记录。React 会多次调用同一个组件，每次调用都用当时的数据描述界面。读代码时可以追踪组件收到的数据、记录与行的对应关系，以及浏览器最终发生的改动。

按[首页](../README.md)启动项目，打开示例页 `/#rendering`。各实验都可以刷新回到初始状态。实现集中在 [Rendering.tsx](../src/lessons/Rendering.tsx)。在仓库根目录运行 `npm test -- tests/rendering.test.tsx`，可自动核对换序、卸载与 DOM 节点复用。[对应测试](../tests/rendering.test.tsx)

## 1. 组件、JSX 与 props

`Rendering` 管理巡检视图，`Panel` 提供带标题的区域，`ServiceRow` 展示一条记录。首次阅读这段 JSX 时，可以从内往外追踪数据。花括号中的 `service` 是 JavaScript 对象。React 调用 `ServiceRow` 时把它放进 props。自定义组件首字母大写，`<li>` 等小写标签对应 DOM 元素。

```tsx
{visible.map(service => <ServiceRow key={service.id} service={service} />)}
```

**动手**　刷新。可以看到“服务巡检”和三个各有名称的输入框。勾选“只看告警”，区域标题仍在，列表只剩 `billing-api`，其中输入框的标签为“billing-api 交接备注”。同一个 `ServiceRow` 会根据收到的 `service.name` 生成对应标签。

**追踪组合**　查看 `Panel` 的 `<h2>{title}</h2>` 和 `{children}`。在 `Rendering` 的 `<Panel title="服务巡检">` 中把标题改成“夜班巡检”，保存后标题会更新，巡检控件仍然显示。写在起止标签之间的 JSX 通过 `children` 交给容器。试完可以还原标题。[组件](https://react.dev/learn/your-first-component) · [JSX](https://react.dev/learn/writing-markup-with-jsx) · [传递 props](https://react.dev/learn/passing-props-to-a-component)

## 2. 纯渲染与只读输入

把渲染当作构造响应的纯计算。其中的数据来源是 props、state 和 context 的当前值。相同输入应描述相同界面。在渲染期间改写共享数组，会让后续调用读到前一次遗留的顺序。

```tsx
const matching = alertsOnly ? catalog.filter(service => !service.healthy) : catalog
const visible = reverseOrder ? [...matching].reverse() : matching
```

**动手**　刷新，连续点两次“反转顺序”。第一轮列表首行变成 `mail-worker`，第二轮恢复为 `orders-api`。两轮中，“目录顺序”一行始终以 `orders-api` 开头。全量模式下 `matching` 指向模块级 `catalog`，`reverse()` 会修改调用它的数组，所以先复制再反转。这里没有改动服务对象，数组浅拷贝已经足够。[保持组件纯粹](https://react.dev/learn/keeping-components-pure)

## 3. 条件与列表

列表通常先在 JavaScript 中筛选，再将每个结果映射为 JSX。列表层决定展示哪些记录，行组件用 `service.healthy ? '正常' : '告警'` 决定状态文字。两者都能直接从原始数据计算。

**动手**　刷新，确认初始共 3 项且只有 `billing-api` 标为“告警”。勾选“只看告警”，确认数量变为 1，唯一一行标为“告警”。取消勾选，三行重新出现。查看源码中的 `visible.length`，它取自生成行的同一份数组，所以数量和列表一起更新。[条件渲染](https://react.dev/learn/conditional-rendering) · [列表渲染](https://react.dev/learn/rendering-lists)

## 4. key 与行的身份

业务主键可以帮助 React 在同一父节点的子项之间对应前后两次渲染。示例把 `service.id` 传给 `key`，每行的交接草稿由该行自己的 `useState` 保存。排序改变位置时，React 仍然能找到同一个服务对应的行。组件需要读取 ID 时用 `service.id`，因为 React 会单独处理 `key`。

**动手**　刷新，在第一行 `orders-api` 填“等慢查询日志”，点“反转顺序”。最后一行现在是 `orders-api`，文字随它移动，第一行 `mail-worker` 仍为空。再勾选、取消“只看告警”，这一次 `orders-api` 的文字清空了。筛选期间该行已卸载，恢复展示会创建新的行实例。要让草稿跨卸载保存，可以按服务 ID 存到仍挂载的父组件。[列表中的 key](https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key) · [保留与重置状态](https://react.dev/learn/preserving-and-resetting-state)

## 5. 触发、渲染与提交

第一次挂载或更新 state 会触发渲染。渲染阶段，React 调用组件计算下一份界面描述。提交阶段，React 将需要的改动应用到 DOM，随后浏览器可以绘制。判断一个输入框是否被替换，需要观察 DOM 节点身份，仅看屏幕上的文字可能无法区分。

**动手**　刷新，记下“巡检轮次：1”。在 Chrome 或 Edge 的“检查”工具中选中 `orders-api` 的文本输入框，切到 Console 执行 `const oldInput = $0`。点“下一轮巡检”，轮次变为 2。再次用“检查”选中同一个业务输入框，执行 `oldInput === $0`，结果为 `true`。按钮更新了父组件的 state，提交后计数文字变化，原来的输入节点被保留。再次实验时可刷新页面重置控制台变量。[渲染与提交](https://react.dev/learn/render-and-commit)

## 合上笔记自测

1. 为什么把 `catalog.reverse()` 放在渲染中会影响再次打开示例时的目录顺序？
2. 如果把 `key` 改为数组下标，前三个草稿位置在反转后会如何对应？
3. 轮次变化且输入框节点保持相同，能据此推断 `Rendering` 没有再次执行吗？

<details>
<summary>核对答案</summary>

1. `reverse()` 就地修改模块级数组，同一页面运行期间的其他渲染也会读取修改后的值。
2. React 会按位置匹配。最初第一行的草稿仍然属于第一行的组件实例，反转后看起来会挂到 `mail-worker` 上。可在源码里把 `visible.map(service => …)` 改成带 `index` 参数，并用 `key={index}`，刷新后重复实验 4，再还原。
3. 不能。React 可以重新执行组件来计算界面，并复用现有输入节点，只更新变化的文本。

</details>

接着复习[事件、状态与工单队列](02-interaction.md)。
