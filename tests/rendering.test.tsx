import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import Rendering from '../src/lessons/Rendering'

it('按服务 ID 保留换序后的草稿，卸载行后重新建立空草稿', () => {
  render(<Rendering />)
  const initialRows = screen.getAllByRole('listitem')
  expect(initialRows).toHaveLength(3)
  expect(initialRows[0]).toHaveTextContent('orders-api')

  const orders = screen.getByRole('textbox', { name: 'orders-api 交接备注' })
  fireEvent.change(orders, { target: { value: '等慢查询日志' } })
  fireEvent.click(screen.getByRole('button', { name: '反转顺序' }))
  expect(screen.getByText(/^目录顺序/)).toHaveTextContent('orders-api → billing-api → mail-worker')
  expect(screen.getAllByRole('listitem')[2]).toContainElement(orders)
  expect(orders).toHaveValue('等慢查询日志')
  expect(screen.getByRole('textbox', { name: 'mail-worker 交接备注' })).toHaveValue('')

  const filter = screen.getByRole('checkbox', { name: '只看告警' })
  fireEvent.click(filter)
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
  expect(screen.getByRole('listitem')).toHaveTextContent('billing-api · 告警')
  fireEvent.click(filter)
  expect(screen.getByRole('textbox', { name: 'orders-api 交接备注' })).toHaveValue('')
})

it('轮次变化会更新文字并保留原输入节点', () => {
  render(<Rendering />)
  const input = screen.getByRole('textbox', { name: 'orders-api 交接备注' })
  fireEvent.click(screen.getByRole('button', { name: '下一轮巡检' }))
  expect(screen.getByText(/^巡检轮次/)).toHaveTextContent('巡检轮次：2 · 当前显示：3 项')
  expect(screen.getByRole('textbox', { name: 'orders-api 交接备注' })).toBe(input)
})
