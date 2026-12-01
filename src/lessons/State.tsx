import { createContext, useContext, useReducer, useState } from 'react'
import type { Dispatch } from 'react'

type Ticket = {
  id: string
  title: string
  status: 'open' | 'closed'
}

type Board = { tickets: Ticket[]; selectedId: string }
type Action =
  | { type: 'selected'; id: string }
  | { type: 'statusChanged'; id: string; status: Ticket['status'] }

const initialBoard: Board = {
  tickets: [
    { id: 'T-41', title: '网关超时', status: 'open' },
    { id: 'T-42', title: '支付回调积压', status: 'open' },
  ],
  selectedId: 'T-41',
}

function boardReducer(board: Board, action: Action): Board {
  switch (action.type) {
    case 'selected':
      return { ...board, selectedId: action.id }
    case 'statusChanged':
      return {
        ...board,
        tickets: board.tickets.map(ticket =>
          ticket.id === action.id ? { ...ticket, status: action.status } : ticket,
        ),
      }
  }
}

const BoardContext = createContext<Board | null>(null)
const DispatchContext = createContext<Dispatch<Action> | null>(null)

function useBoard() {
  const board = useContext(BoardContext)
  if (!board) throw new Error('工单视图需要 BoardContext')
  return board
}

function useBoardDispatch() {
  const dispatch = useContext(DispatchContext)
  if (!dispatch) throw new Error('工单操作需要 DispatchContext')
  return dispatch
}

const statusLabels = { open: '待处理', closed: '已关闭' }

function TicketList() {
  const { tickets, selectedId } = useBoard()
  const dispatch = useBoardDispatch()
  const openCount = tickets.filter(ticket => ticket.status === 'open').length

  return (
    <section>
      <h2>值班队列</h2>
      <p>待处理数 <output aria-label="待处理数">{openCount}</output></p>
      <ul>
        {tickets.map(ticket => (
          <li key={ticket.id}>
            <button
              type="button"
              aria-pressed={ticket.id === selectedId}
              onClick={() => dispatch({ type: 'selected', id: ticket.id })}
            >
              {ticket.id} {ticket.title}
            </button>
            {' '}{statusLabels[ticket.status]}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Draft({ label, ticketId }: { label: string; ticketId: string }) {
  const [draft, setDraft] = useState('')
  return (
    <label>
      {label}（{ticketId}）
      <input value={draft} onChange={event => setDraft(event.target.value)} />
    </label>
  )
}

function TicketDetail() {
  const { tickets, selectedId } = useBoard()
  const dispatch = useBoardDispatch()
  const ticket = tickets.find(item => item.id === selectedId)
  if (!ticket) return <p>请选择工单</p>
  const nextStatus = ticket.status === 'open' ? 'closed' : 'open'

  return (
    <section>
      <h2>工单详情</h2>
      <p>{ticket.id} · {ticket.title} · {statusLabels[ticket.status]}</p>
      <button
        type="button"
        onClick={() => dispatch({ type: 'statusChanged', id: ticket.id, status: nextStatus })}
      >
        {ticket.status === 'open' ? '关闭当前工单' : '重新打开工单'}
      </button>
      <fieldset>
        <legend>切换工单时的草稿</legend>
        <Draft label="沿用草稿" ticketId={ticket.id} />
        <Draft key={ticket.id} label="按工单重置" ticketId={ticket.id} />
      </fieldset>
    </section>
  )
}

export default function State() {
  const [board, dispatch] = useReducer(boardReducer, initialBoard)
  return (
    <BoardContext.Provider value={board}>
      <DispatchContext.Provider value={dispatch}>
        <TicketList />
        <TicketDetail />
      </DispatchContext.Provider>
    </BoardContext.Provider>
  )
}
