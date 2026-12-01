import { useState, type ReactNode } from 'react'

type Service = Readonly<{
  id: string
  name: string
  healthy: boolean
}>

const catalog: readonly Service[] = [
  { id: 'svc-1', name: 'orders-api', healthy: true },
  { id: 'svc-2', name: 'billing-api', healthy: false },
  { id: 'svc-3', name: 'mail-worker', healthy: true },
]

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function ServiceRow({ service }: { service: Service }) {
  const [draft, setDraft] = useState('')

  return (
    <li>
      <strong>{service.name}</strong> · {service.healthy ? '正常' : '告警'}
      <label>
        {service.name} 交接备注
        <input value={draft} onChange={event => setDraft(event.target.value)} />
      </label>
    </li>
  )
}

export default function Rendering() {
  const [alertsOnly, setAlertsOnly] = useState(false)
  const [reverseOrder, setReverseOrder] = useState(false)
  const [round, setRound] = useState(1)
  const matching = alertsOnly ? catalog.filter(service => !service.healthy) : catalog
  const visible = reverseOrder ? [...matching].reverse() : matching

  return (
    <Panel title="服务巡检">
      <p>目录顺序：{catalog.map(service => service.name).join(' → ')}</p>
      <label>
        <input type="checkbox" checked={alertsOnly} onChange={event => setAlertsOnly(event.target.checked)} />
        只看告警
      </label>
      <button onClick={() => setReverseOrder(previous => !previous)}>反转顺序</button>
      <button onClick={() => setRound(previous => previous + 1)}>下一轮巡检</button>
      <p>巡检轮次：{round} · 当前显示：{visible.length} 项</p>
      <ul>
        {visible.map(service => <ServiceRow key={service.id} service={service} />)}
      </ul>
    </Panel>
  )
}
