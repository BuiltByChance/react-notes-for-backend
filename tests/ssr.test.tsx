import { act } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import QueueCard from '../src/ssr/QueueCard'

it('服务端输出带数据的 HTML，接管后复用按钮并处理点击', async () => {
  const container = document.createElement('div')
  container.innerHTML = renderToString(<QueueCard queue="billing" />)
  const button = container.querySelector('button')!
  expect(container).toHaveTextContent('账单队列')
  button.click()
  expect(container.querySelector('output')).toHaveTextContent('8')

  const onRecoverableError = vi.fn()
  let root!: Root
  try {
    await act(async () => {
      root = hydrateRoot(container, <QueueCard queue="billing" />, { onRecoverableError })
    })
    expect(container.querySelector('button')).toBe(button)
    await act(async () => button.click())
    expect(container.querySelector('output')).toHaveTextContent('7')
    expect(onRecoverableError).not.toHaveBeenCalled()
  } finally {
    if (root) await act(async () => root.unmount())
  }
})

it('两端首次渲染选了不同队列时报告 hydration 错误', async () => {
  const container = document.createElement('div')
  container.innerHTML = renderToString(<QueueCard queue="billing" />)
  const onRecoverableError = vi.fn()
  let root!: Root
  try {
    await act(async () => {
      root = hydrateRoot(container, <QueueCard queue="mail" />, { onRecoverableError })
    })
    expect(onRecoverableError).toHaveBeenCalled()
    expect(container).toHaveTextContent('邮件队列')
    expect(container.querySelector('output')).toHaveTextContent('3')
  } finally {
    if (root) await act(async () => root.unmount())
  }
})
