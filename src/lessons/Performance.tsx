import { memo, Profiler, Suspense, use, useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import type { ProfilerOnRenderCallback } from 'react';

const serviceNames = ['api', 'auth', 'billing'];
const logs = Array.from({ length: 3000 }, (_, index) => ({
  service: serviceNames[index % serviceNames.length],
  failed: index % 10 === 0,
}));

function summarize(errorsOnly: boolean) {
  const totals = new Map<string, number>();
  for (const log of logs) {
    if (!errorsOnly || log.failed) {
      totals.set(log.service, (totals.get(log.service) ?? 0) + 1);
    }
  }
  return Array.from(totals, ([service, total]) => ({ service, total }));
}

type TableProps = { rows: ReturnType<typeof summarize>; onPick: (service: string) => void };

const ServiceTable = memo(function ServiceTable({ rows, onPick }: TableProps) {
  return (
    <Profiler id="服务子表" onRender={logProfile}>
      <table>
        <caption>按服务汇总请求</caption>
        <thead><tr><th scope="col">服务</th><th scope="col">请求数</th></tr></thead>
        <tbody>{rows.map(({ service, total }) => (
          <tr key={service}>
            <th scope="row"><button onClick={() => onPick(service)}>{service}</button></th>
            <td>{total}</td>
          </tr>
        ))}</tbody>
      </table>
    </Profiler>
  );
});

function MemoLab() {
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [heartbeat, setHeartbeat] = useState(0);
  const [freshProps, setFreshProps] = useState(false);
  const [selected, setSelected] = useState('无');
  const [comparison, setComparison] = useState('尚未保存。');
  const snapshot = useRef<TableProps | null>(null);

  const rows = useMemo(() => summarize(errorsOnly), [errorsOnly]);
  const pick = useCallback((service: string) => setSelected(service), []);
  const tableRows = freshProps ? [...rows] : rows;
  const onPick = freshProps ? (service: string) => pick(service) : pick;

  function saveProps() {
    snapshot.current = { rows: tableRows, onPick };
    setComparison('已保存，可以更新父组件后比较。');
  }

  function compareProps() {
    const saved = snapshot.current;
    if (!saved) return;
    const sameRows = Object.is(saved.rows, tableRows);
    const sameCallback = Object.is(saved.onPick, onPick);
    setComparison(`行数组${sameRows ? '相同' : '不同'}，回调${sameCallback ? '相同' : '不同'}。`);
  }

  return (
    <section>
      <h2>请求汇总与父组件更新</h2>
      <label><input type="checkbox" checked={errorsOnly}
        onChange={(event) => setErrorsOnly(event.target.checked)} />仅统计错误请求</label>
      <label><input type="checkbox" checked={freshProps}
        onChange={(event) => setFreshProps(event.target.checked)} />每次渲染复制数组并包装回调</label>
      <p>心跳序号 {heartbeat}，选中服务 {selected}</p>
      <button onClick={() => setHeartbeat((value) => value + 1)}>模拟一次心跳</button>
      <button onClick={saveProps}>保存当前 props</button>
      <button onClick={compareProps}>比较 props</button>
      <p role="status">{comparison}</p>
      <ServiceTable rows={tableRows} onPick={onPick} />
    </section>
  );
}

const logProfile: ProfilerOnRenderCallback = (id, phase, actualDuration, baseDuration) => {
  console.info(`[React Profiler] ${id}`, { phase, actualDuration, baseDuration });
};

type View = { errorsOnly: boolean; count: Promise<number> };

function Result({ view }: { view: View | null }) {
  const count = view ? use(view.count) : logs.length;
  return <p>已显示{view?.errorsOnly ? '错误' : '全部'}请求，共 {count} 条。</p>;
}

function DeferredLab() {
  const [target, setTarget] = useState<View | null>(null);
  const deferred = useDeferredValue(target);
  const deliver = useRef<(() => void) | null>(null);
  const stale = target !== deferred;

  function switchView() {
    const errorsOnly = !target?.errorsOnly;
    const count = new Promise<number>((resolve) => {
      deliver.current = () => resolve(errorsOnly ? logs.filter((log) => log.failed).length : logs.length);
    });
    setTarget({ errorsOnly, count });
  }

  return (
    <section>
      <h2>切换日志视图</h2>
      <button disabled={stale} onClick={switchView}>切换查询范围</button>
      <button disabled={!stale} onClick={() => deliver.current?.()}>交付查询结果</button>
      <p>当前目标为{target?.errorsOnly ? '错误' : '全部'}请求。</p>
      {stale && <p role="status">正在更新，保留上一次的结果。</p>}
      <Suspense fallback={<p>首次载入视图…</p>}>
        <Result view={deferred} />
      </Suspense>
    </section>
  );
}

export default function Performance() {
  return (
    <>
      <Profiler id="请求汇总" onRender={logProfile}><MemoLab /></Profiler>
      <DeferredLab />
    </>
  );
}
