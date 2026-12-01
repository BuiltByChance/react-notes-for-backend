import { hydrateRoot } from 'react-dom/client'
import QueueCard from './QueueCard'
import '../styles.css'

const container = document.getElementById('ssr-root')!
const connect = document.querySelector<HTMLButtonElement>('#connect')!
const message = document.getElementById('connection')!
const queue = container.dataset.queue === 'billing' ? 'billing' : 'mail'

// 教学用开关，便于在同一个页面观察 hydration 前后两个阶段。
connect.addEventListener('click', () => {
  hydrateRoot(container, <QueueCard queue={queue} />)
  connect.disabled = true
  message.textContent = '已调用 hydrateRoot，可以处理队列。'
}, { once: true })
