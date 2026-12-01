import { useState, type FormEvent } from 'react'

function RetryCounter() {
  const [retries, setRetries] = useState(0)
  const [observed, setObserved] = useState<number | null>(null)

  function replaceThreeTimes() {
    setRetries(retries + 1)
    setRetries(retries + 1)
    setRetries(retries + 1)
    setObserved(retries)
  }

  function incrementThreeTimes() {
    setRetries(previous => previous + 1)
    setRetries(previous => previous + 1)
    setRetries(previous => previous + 1)
    setObserved(retries)
  }

  function reset() {
    setRetries(0)
    setObserved(null)
  }

  return (
    <section>
      <h2>重试计数器</h2>
      <p>已排队重试：{retries}</p>
      <p>处理函数内读到：{observed ?? '尚未点击'}</p>
      <button onClick={replaceThreeTimes}>按快照加三次</button>
      <button onClick={incrementThreeTimes}>按队列加三次</button>
      <button onClick={reset}>清零</button>
    </section>
  )
}

type Ticket = Readonly<{ id: number; title: string; closed: boolean }>

const initialTickets: readonly Ticket[] = [
  { id: 101, title: '订单超时', closed: false },
  { id: 102, title: '缓存回填', closed: true },
]

function NewTicket({ onCreate }: { onCreate: (title: string) => void }) {
  const [draft, setDraft] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = draft.trim()
    if (!title) return
    onCreate(title)
    setDraft('')
  }

  return (
    <form onSubmit={submit}>
      <label>
        新工单标题
        <input value={draft} onChange={event => setDraft(event.target.value)} />
      </label>
      <button type="submit" disabled={!draft.trim()}>创建工单</button>
    </form>
  )
}

function TicketList({ tickets, onToggle }: {
  tickets: readonly Ticket[]
  onToggle: (id: number) => void
}) {
  if (tickets.length === 0) return <p>没有符合条件的工单</p>
  return (
    <ul>
      {tickets.map(ticket => (
        <li key={ticket.id}>
          #{ticket.id} {ticket.title} · {ticket.closed ? '已关闭' : '待处理'}
          <button onClick={() => onToggle(ticket.id)}>
            {ticket.closed ? '重新打开' : '关闭'} #{ticket.id}
          </button>
        </li>
      ))}
    </ul>
  )
}

function TicketQueue() {
  const [tickets, setTickets] = useState<readonly Ticket[]>(initialTickets)
  const [openOnly, setOpenOnly] = useState(false)
  const openTickets = tickets.filter(ticket => !ticket.closed)
  const visible = openOnly ? openTickets : tickets

  function createTicket(title: string) {
    setTickets(previous => {
      const nextId = (previous[previous.length - 1]?.id ?? 100) + 1
      return [...previous, { id: nextId, title, closed: false }]
    })
  }

  function toggleTicket(id: number) {
    setTickets(previous => previous.map(ticket =>
      ticket.id === id ? { ...ticket, closed: !ticket.closed } : ticket,
    ))
  }

  return (
    <section>
      <h2>工单队列</h2>
      <NewTicket onCreate={createTicket} />
      <label>
        <input type="checkbox" checked={openOnly} onChange={event => setOpenOnly(event.target.checked)} />
        只看待处理
      </label>
      <p>待处理 {openTickets.length} / 共 {tickets.length} 张</p>
      <TicketList tickets={visible} onToggle={toggleTicket} />
    </section>
  )
}

export default function Interaction() {
  return (
    <>
      <RetryCounter />
      <TicketQueue />
    </>
  )
}
