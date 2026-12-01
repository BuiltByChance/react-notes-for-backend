import { Component, Suspense, use, useActionState, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type Receipt = { accepted: number; message: string };
type Reply = 'accept' | 'unavailable';

function TicketForm() {
  const [title, setTitle] = useState('账单对账');
  const deliver = useRef<((reply: Reply) => void) | null>(null);
  // 离开实验时结束仍在等待的 Action。
  useEffect(() => () => deliver.current?.('unavailable'), []);

  async function submit(previous: Receipt, data: FormData): Promise<Receipt> {
    const submittedTitle = String(data.get('title') ?? '').trim();
    if (!submittedTitle) return { ...previous, message: '请填写工单标题。' };
    const reply = await new Promise<Reply>((resolve) => {
      deliver.current = resolve;
    });
    deliver.current = null;
    if (reply === 'unavailable') {
      return { ...previous, message: '模拟服务返回 503，请重试。' };
    }
    return { accepted: previous.accepted + 1, message: `已受理「${submittedTitle}」。` };
  }

  const [receipt, formAction, pending] = useActionState(submit, {
    accepted: 0, message: '等待提交。',
  });

  return (
    <section>
      <h2>工单提交</h2>
      <form action={formAction}>
        <label>工单标题 <input name="title" value={title} required
          onChange={(event) => setTitle(event.target.value)} readOnly={pending} /></label>
        <button type="submit" disabled={pending}>{pending ? '正在提交' : '提交工单'}</button>
      </form>
      <fieldset>
        <legend>模拟工单服务的响应</legend>
        <button disabled={!pending} onClick={() => deliver.current?.('unavailable')}>返回 503</button>
        <button disabled={!pending} onClick={() => deliver.current?.('accept')}>返回 201</button>
      </fieldset>
      <p role="status">{receipt.message} 已受理总数 {receipt.accepted}</p>
    </section>
  );
}

class ReportBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }

  render() {
    if (this.state.error) return <p role="alert">{this.state.error}</p>;
    return this.props.children;
  }
}

function Report({ result }: { result: Promise<string> }) {
  const message = use(result);
  return <p>{message}</p>;
}

function HealthReport() {
  const [request, setRequest] = useState<{ id: number; result: Promise<string> } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const deliver = useRef<((success: boolean) => void) | null>(null);

  function requestReport() {
    const result = new Promise<string>((resolve, reject) => {
      deliver.current = (success) => {
        if (success) resolve('健康报告已就绪，3 项检查通过。');
        else reject(new Error('报告生成失败，请重新读取。'));
      };
    });
    setRequest({ id: (request?.id ?? 0) + 1, result });
    setWaiting(true);
  }

  function respond(success: boolean) {
    deliver.current?.(success);
    deliver.current = null;
    setWaiting(false);
  }

  return (
    <section>
      <h2>健康报告</h2>
      <button disabled={waiting} onClick={requestReport}>{request ? '重新读取报告' : '读取报告'}</button>
      <fieldset>
        <legend>模拟报告服务的响应</legend>
        <button disabled={!waiting} onClick={() => respond(true)}>交付报告</button>
        <button disabled={!waiting} onClick={() => respond(false)}>报告生成失败</button>
      </fieldset>
      {request ? (
        <ReportBoundary key={request.id}>
          <Suspense fallback={<p role="status">正在生成健康报告…</p>}>
            <Report result={request.result} />
          </Suspense>
        </ReportBoundary>
      ) : <p>尚未读取报告。</p>}
    </section>
  );
}

export default function Async() {
  return <><TicketForm /><HealthReport /></>;
}
