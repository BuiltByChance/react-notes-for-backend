import { useState } from 'react'

const queues = {
  mail: { name: '邮件队列', count: 3 },
  billing: { name: '账单队列', count: 8 },
}
export type QueueId = keyof typeof queues

export default function QueueCard({ queue }: { queue: QueueId }) {
  const { name, count } = queues[queue]
  const [pending, setPending] = useState(count)
  return (
    <section>
      <h2>{name}</h2>
      <p>等待处理 <output aria-label="待处理数量">{pending}</output> 项</p>
      <button type="button" disabled={pending === 0} onClick={() => setPending((n) => n - 1)}>处理一项</button>
    </section>
  )
}
