# 06 · 服务汇总的渲染性能

监控页上，心跳频繁更新，筛选条件偶尔变化。两种更新都能让父组件重新执行，但只有第二种需要重新计算服务请求数。复习时分别追踪三个对象：计算得到的数组、传给子组件的回调、用户当前想看的查询结果。

按[首页](../README.md)启动开发服务器，在首页选第 06 章，或打开 `/#performance`。样本固定为 3,000 条记录，分给三个服务，每十条有一条错误记录。刷新页面可以重做以下实验。[本章源码](../src/lessons/Performance.tsx) · [交互测试](../tests/performance.test.tsx)

## 1. 先测量一次具体交互

打开浏览器开发者工具的 Console，保留 Info 级别，筛选 `[React Profiler]`。点“模拟一次心跳”，序号增加，三项服务的请求数仍各为 1,000。勾选“仅统计错误请求”，各行变为 100。展开这两次操作产生的记录，查看 `phase`、`actualDuration` 和 `baseDuration`。

示例用 `<Profiler>` 包住“请求汇总”这棵子树。提交后，回调报告该次渲染所花的时间（毫秒），以及根据子树各组件最近渲染耗时估算的全量渲染成本。先选定用户感觉慢的操作，再在相同样本和设备上重复测量；很小的耗时可能接近采样精度。表中数值用于验算业务逻辑，耗时用于寻找值得继续检查的组件。常规生产构建默认关闭这组采样，复现本实验使用开发服务器。[Profiler 的位置与回调](../src/lessons/Performance.tsx) · [Profiler 参数与生产构建说明](https://react.dev/reference/react/Profiler)

## 2. 哪次更新需要重新做聚合

刷新，保持两个复选框未勾选，依次点“保存当前 props”“模拟一次心跳”“比较 props”。应看到“行数组相同，回调相同。”。保留这次保存的基线，勾选“仅统计错误请求”，再点“比较 props”。此时看到“行数组不同，回调相同。”，各行都是 100。

```tsx
const rows = useMemo(() => summarize(errorsOnly), [errorsOnly]);
const pick = useCallback((service: string) => setSelected(service), []);
```

`summarize` 只读取固定样本与筛选条件。筛选状态变更后，要重新遍历记录、分组并生成数组；心跳只改变父组件的另一个 state。在正常挂载的这个实验中，`useMemo` 按 `Object.is` 比较依赖，条件相同可以复用上次的结果。若数据改成由 props 传入，数据本身也应进入依赖。把聚合函数写成纯函数，即使 React 重新计算，统计结果也正确。这个缓存随组件实例存在，刷新后重建。[聚合函数、依赖与比较按钮](../src/lessons/Performance.tsx) · [useMemo](https://react.dev/reference/react/useMemo)

## 3. 子表收到的函数和数组还是原来的对象吗

1. 刷新，点“保存当前 props”，再点表中的 `auth`，最后点“比较 props”。页面记录了选中服务，行数组和回调均相同。
2. 勾选“每次渲染复制数组并包装回调”，重新保存一次，模拟一次心跳后比较。观察到“行数组不同，回调不同。”，请求数仍各为 1,000。

`useCallback` 缓存函数引用。这里回调只使用形参和 React 提供的稳定 setter，因此依赖数组为空。如果回调还要读取当前租户，必须把租户加入依赖，避免读取旧值。传给 `ServiceTable` 的另一个 prop 是 `rows`。子表用 `memo` 包装，默认逐项以 `Object.is` 比较 props。数组副本和新的箭头函数会破坏这种相等关系，即便它们在这次点击后产生相同的业务结果。比较按钮直接检查传入子表的两个值。

**观察子表是否参与本次提交**　在开发服务器中打开 Console，保留 Info 级别，筛选 `[React Profiler]`。清除“每次渲染复制数组并包装回调”的勾选，清空控制台，点一次“模拟一次心跳”，只会出现“请求汇总”的记录。勾选该选项，等页面更新后再次清空控制台，再点一次心跳。现在能同时看到“请求汇总”和“服务子表”。两次操作的服务请求数相同，记录的名称说明了哪些子树参与更新。比较记录时无需记住执行次数或耗时。

“服务子表”的 Profiler 位于 `ServiceTable` 内部。当 React 根据 `memo` 跳过这个子组件，本次心跳仍会更新外层汇总面板。子组件自己的 state 或它订阅的 context 也可触发更新。本例显式展示手动记忆化 API，启用 React Compiler 的项目也可能由编译器完成相应优化。 [ServiceTable 与回调](../src/lessons/Performance.tsx) · [memo](https://react.dev/reference/react/memo) · [useCallback](https://react.dev/reference/react/useCallback)

## 4. 新查询未完成时保留旧结果

在“切换日志视图”区域，按顺序执行以下操作。页面使用一个手动交付的 Promise，所以无需抢在网络回包前观察。

| 操作 | 当前目标 | 屏幕上已经显示的结果 |
| --- | --- | --- |
| 刷新 | 全部请求 | 全部请求，3,000 条 |
| 点“切换查询范围” | 错误请求 | 保留全部请求，3,000 条，旁边标记正在更新 |
| 点“交付查询结果” | 错误请求 | 错误请求，300 条 |
| 再切换一次，先看页面再交付 | 全部请求 | 先保留错误请求 300 条，交付后显示全部 3,000 条 |

`target` 保存这次查询，`deferred = useDeferredValue(target)` 提供渲染结果区使用的查询。点击时先显示新目标，React 随后尝试用新查询渲染结果。子组件用 `use` 读取仍在等待的 Promise，已展示的视图得以保留，直到新结果可提交。比较 `target !== deferred` 就能给旧结果加上更新中的说明。若响应几乎瞬间完成，真实用户可能感觉不到中间状态。这个 API 管理更新的优先级，网络请求的发起、取消或去重仍由数据层决定。[DeferredLab 与 Result](../src/lessons/Performance.tsx) · [useDeferredValue 与过期结果](https://react.dev/reference/react/useDeferredValue#showing-stale-content-while-fresh-content-is-loading)

在 `Result` 中，刷新时 `view` 为 `null`，组件直接显示固定样本条数。切换视图后组件才调用 `use(view.count)`。React 的 `use` API 允许在组件或自定义 Hook 内的条件和循环中读取资源。第 4 章用于订阅的 `useState`、`useEffect` 则必须保持顶层调用顺序。 [官方文档 · use](https://react.dev/reference/react/use)

## 合上笔记自测

1. 服务汇总输出正确，但分析性能时看到每次心跳都要更新子表，应先检查哪两个传入值？
2. 为什么把 `errorsOnly` 从 `useMemo` 的依赖中删掉会引入业务错误？
3. 选择了“错误请求”后仍看到 3,000 条，是哪一份 state 已更新，哪个值仍可保留旧视图？

<details>
<summary>核对答案</summary>

1. 查看 `rows` 与 `onPick` 在两次父渲染之间是否维持相同引用。实验里的“比较 props”能直接区分重新分配和复用。
2. 聚合函数读取了筛选条件。漏掉依赖后切换筛选可能复用旧统计，计数仍停在 1,000。
3. `target` 已经指向新查询。结果区读取的 `deferred` 可以保留上次已展示的“全部请求”，等新数据可用后再追上。

</details>

回到[复习路线](../README.md)。
