import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import Async from '../src/lessons/Async';

it('keeps the draft on a failed Action and increments the accepted count only on success', async () => {
  render(<Async />);
  const title = screen.getByLabelText('工单标题');
  fireEvent.change(title, { target: { value: '订单超时' } });
  fireEvent.click(screen.getByRole('button', { name: '提交工单' }));
  expect(screen.getByRole('button', { name: '正在提交' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: '返回 503' }));
  expect(await screen.findByText('模拟服务返回 503，请重试。 已受理总数 0')).toBeVisible();
  expect(title).toHaveValue('订单超时');
  fireEvent.click(screen.getByRole('button', { name: '提交工单' }));
  fireEvent.click(screen.getByRole('button', { name: '返回 201' }));
  expect(await screen.findByText('已受理「订单超时」。 已受理总数 1')).toBeVisible();
});

it('shows pending, handles a rejected report locally, and recovers with a new request', async () => {
  render(<Async />, { onCaughtError: () => {} });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '读取报告' })); });
  expect(screen.getByText('正在生成健康报告…')).toBeVisible();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '报告生成失败' })); });
  expect(await screen.findByRole('alert')).toHaveTextContent('报告生成失败，请重新读取。');
  expect(screen.getByRole('button', { name: '提交工单' })).toBeEnabled();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '重新读取报告' })); });
  expect(screen.getByText('正在生成健康报告…')).toBeVisible();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '交付报告' })); });
  expect(await screen.findByText('健康报告已就绪，3 项检查通过。')).toBeVisible();
  expect(screen.queryByRole('alert')).toBeNull();
});
