import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import State from '../src/lessons/State'

it('详情和队列读取同一份工单，切换工单后保留各自状态', () => {
  render(<State />)
  expect(screen.getByLabelText('待处理数')).toHaveTextContent('2')
  fireEvent.click(screen.getByRole('button', { name: '关闭当前工单' }))
  expect(screen.getByLabelText('待处理数')).toHaveTextContent('1')
  expect(screen.getByText('T-41 · 网关超时 · 已关闭')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /T-42/ }))
  expect(screen.getByText('T-42 · 支付回调积压 · 待处理')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /T-41/ }))
  fireEvent.click(screen.getByRole('button', { name: '重新打开工单' }))
  expect(screen.getByLabelText('待处理数')).toHaveTextContent('2')
})

it('比较同一位置的状态保留和更换 key 的草稿重置', () => {
  render(<State />)
  fireEvent.change(screen.getByLabelText(/沿用草稿/), { target: { value: '检查网关' } })
  fireEvent.change(screen.getByLabelText(/按工单重置/), { target: { value: '检查网关' } })
  fireEvent.click(screen.getByRole('button', { name: '关闭当前工单' }))
  expect(screen.getByLabelText(/按工单重置/)).toHaveValue('检查网关')
  fireEvent.click(screen.getByRole('button', { name: /T-42/ }))
  expect(screen.getByLabelText(/沿用草稿/)).toHaveValue('检查网关')
  expect(screen.getByLabelText(/按工单重置/)).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: /T-41/ }))
  expect(screen.getByLabelText(/按工单重置/)).toHaveValue('')
})
