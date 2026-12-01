import { useEffect, useRef, useState } from 'react'

function FocusExperiment() {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <section>
      <h2>定位日志筛选框</h2>
      <label>日志关键词<input ref={inputRef} /></label>
      <button type="button" onClick={() => inputRef.current?.focus()}>聚焦筛选框</button>
    </section>
  )
}

type Service = '订单' | '支付'

function useDeliveryCount(bus: EventTarget, service: Service, panel: string) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    function receive() {
      setCount(previous => previous + 1)
    }
    console.debug('订阅', panel, service)
    bus.addEventListener(service, receive)
    return () => {
      console.debug('退订', panel, service)
      bus.removeEventListener(service, receive)
    }
  }, [bus, service, panel])
  return count
}

function Monitor({ bus, service, panel }: { bus: EventTarget; service: Service; panel: string }) {
  const count = useDeliveryCount(bus, service, panel)
  return (
    <p>
      {panel} · 监听{service} · 累计 <output aria-label={panel + '累计'}>{count}</output> 条
    </p>
  )
}

function SubscriptionExperiment() {
  const [bus] = useState(() => new EventTarget())
  const [service, setService] = useState<Service>('订单')
  const [showMirror, setShowMirror] = useState(true)
  return (
    <section>
      <h2>服务消息订阅</h2>
      <label>
        主面板频道
        <select value={service} onChange={event => setService(event.target.value as Service)}>
          <option>订单</option>
          <option>支付</option>
        </select>
      </label>
      <button type="button" onClick={() => bus.dispatchEvent(new Event('订单'))}>推送订单消息</button>
      <button type="button" onClick={() => bus.dispatchEvent(new Event('支付'))}>推送支付消息</button>
      <button type="button" onClick={() => setShowMirror(visible => !visible)}>
        {showMirror ? '卸载副面板' : '挂载副面板'}
      </button>
      <Monitor bus={bus} service={service} panel="主面板" />
      {showMirror && <Monitor bus={bus} service="订单" panel="副面板" />}
    </section>
  )
}

type StatusRequest = {
  id: number
  service: Service
  response: Promise<string>
  respond: () => void
}

// 以按钮控制 Promise 何时完成，让每次实验都能得到相同的返回顺序。
function requestLatency(id: number, service: Service): StatusRequest {
  let fulfill!: (value: string) => void
  const response = new Promise<string>(resolve => { fulfill = resolve })
  return {
    id,
    service,
    response,
    respond: () => fulfill(service === '订单' ? '订单 42 ms' : '支付 86 ms'),
  }
}

function ResponseExperiment() {
  const nextId = useRef(1)
  const [pending, setPending] = useState<StatusRequest[]>([])
  const [current, setCurrent] = useState<StatusRequest | null>(null)
  const [result, setResult] = useState<{ id: number; message: string } | null>(null)

  useEffect(() => {
    if (!current) return
    let ignore = false
    current.response.then(message => {
      if (!ignore) setResult({ id: current.id, message })
    })
    return () => { ignore = true }
  }, [current])

  function query(service: Service) {
    const request = requestLatency(nextId.current++, service)
    setPending(previous => [...previous, request])
    setCurrent(request)
  }

  function deliver(request: StatusRequest) {
    request.respond()
    setPending(previous => previous.filter(item => item.id !== request.id))
  }

  let message = '尚未查询'
  if (current) {
    message = result?.id === current.id ? result.message : '等待' + current.service + '响应'
  }

  return (
    <section>
      <h2>控制响应顺序</h2>
      <button type="button" onClick={() => query('订单')}>查询订单</button>
      <button type="button" onClick={() => query('支付')}>查询支付</button>
      <p>当前查询 <output aria-label="当前查询结果" aria-live="polite">{message}</output></p>
      <fieldset>
        <legend>模拟服务端待返回的请求</legend>
        {pending.length === 0 && <p>队列为空</p>}
        {pending.map(request => (
          <button type="button" key={request.id} onClick={() => deliver(request)}>
            返回 #{request.id} {request.service}
          </button>
        ))}
      </fieldset>
    </section>
  )
}

export default function Effects() {
  return (
    <>
      <FocusExperiment />
      <SubscriptionExperiment />
      <ResponseExperiment />
    </>
  )
}
