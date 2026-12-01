import { StrictMode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import Effects from '../src/lessons/Effects'

it('DOM ref 把焦点交回输入框', () => {
  render(<Effects />)
  fireEvent.click(screen.getByRole('button', { name: '聚焦筛选框' }))
  expect(screen.getByLabelText('日志关键词')).toHaveFocus()
})

it('开发检查、换频道和卸载之后，消息只送达活跃的订阅', () => {
  render(<StrictMode><Effects /></StrictMode>)
  const sendOrder = screen.getByRole('button', { name: '推送订单消息' })
  fireEvent.click(sendOrder)
  expect(screen.getByLabelText('主面板累计')).toHaveTextContent('1')
  expect(screen.getByLabelText('副面板累计')).toHaveTextContent('1')

  fireEvent.change(screen.getByLabelText('主面板频道'), { target: { value: '支付' } })
  fireEvent.click(sendOrder)
  expect(screen.getByLabelText('主面板累计')).toHaveTextContent('1')
  expect(screen.getByLabelText('副面板累计')).toHaveTextContent('2')
  fireEvent.click(screen.getByRole('button', { name: '推送支付消息' }))
  expect(screen.getByLabelText('主面板累计')).toHaveTextContent('2')
  expect(screen.getByLabelText('副面板累计')).toHaveTextContent('2')

  fireEvent.click(screen.getByRole('button', { name: '卸载副面板' }))
  fireEvent.click(sendOrder)
  fireEvent.click(screen.getByRole('button', { name: '挂载副面板' }))
  expect(screen.getByLabelText('副面板累计')).toHaveTextContent('0')
  fireEvent.click(sendOrder)
  expect(screen.getByLabelText('副面板累计')).toHaveTextContent('1')
  expect(screen.getByLabelText('主面板累计')).toHaveTextContent('2')
})

it('后发请求先完成后，旧响应无法覆盖已经展示的结果', async () => {
  render(<Effects />)
  const result = screen.getByLabelText('当前查询结果')
  fireEvent.click(screen.getByRole('button', { name: '查询订单' }))
  fireEvent.click(screen.getByRole('button', { name: '查询支付' }))
  expect(result).toHaveTextContent('等待支付响应')
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '返回 #2 支付' })) })
  expect(result).toHaveTextContent('支付 86 ms')
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '返回 #1 订单' })) })
  expect(result).toHaveTextContent('支付 86 ms')
  expect(screen.getByText('队列为空')).toBeVisible()
})

it('同一服务的两次查询也使用各自的请求身份', async () => {
  render(<Effects />)
  const query = screen.getByRole('button', { name: '查询订单' })
  const result = screen.getByLabelText('当前查询结果')
  fireEvent.click(query)
  fireEvent.click(query)
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '返回 #1 订单' })) })
  expect(result).toHaveTextContent('等待订单响应')
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '返回 #2 订单' })) })
  expect(result).toHaveTextContent('订单 42 ms')
})
