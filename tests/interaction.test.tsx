import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import Interaction from '../src/lessons/Interaction'

it('同一事件的快照与队列重现 0→1→4→5', () => {
  render(<Interaction />)
  const snapshot = screen.getByRole('button', { name: '按快照加三次' })
  fireEvent.click(snapshot)
  expect(screen.getByText('已排队重试：1')).toBeVisible()
  expect(screen.getByText('处理函数内读到：0')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '按队列加三次' }))
  expect(screen.getByText('已排队重试：4')).toBeVisible()
  expect(screen.getByText('处理函数内读到：1')).toBeVisible()
  fireEvent.click(snapshot)
  expect(screen.getByText('已排队重试：5')).toBeVisible()
  expect(screen.getByText('处理函数内读到：4')).toBeVisible()
})

it('从受控草稿创建工单后正确切换状态与摘要', () => {
  render(<Interaction />)
  const draft = screen.getByRole('textbox', { name: '新工单标题' })
  const create = screen.getByRole('button', { name: '创建工单' })
  fireEvent.change(draft, { target: { value: ' ' } })
  expect(create).toBeDisabled()
  fireEvent.change(draft, { target: { value: ' 索引重建 ' } })
  fireEvent.click(create)
  expect(draft).toHaveValue('')
  expect(screen.getByText('#103 索引重建 · 待处理')).toBeVisible()
  expect(screen.getByText('待处理 2 / 共 3 张')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '关闭 #103' }))
  expect(screen.getByText('#103 索引重建 · 已关闭')).toBeVisible()
  expect(screen.getByText('待处理 1 / 共 3 张')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: '重新打开 #103' }))
  expect(screen.getByText('待处理 2 / 共 3 张')).toBeVisible()
})

it('只看待处理切换的是可见列表，关闭后工单仍在全集内', () => {
  render(<Interaction />)
  const filter = screen.getByRole('checkbox', { name: '只看待处理' })
  fireEvent.click(filter)
  expect(screen.queryByText(/^#102 /)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '关闭 #101' }))
  expect(screen.getByText('没有符合条件的工单')).toBeVisible()
  expect(screen.getByText('待处理 0 / 共 2 张')).toBeVisible()
  fireEvent.click(filter)
  expect(screen.getByText('#101 订单超时 · 已关闭')).toBeVisible()
  expect(screen.getByText('#102 缓存回填 · 已关闭')).toBeVisible()
})
