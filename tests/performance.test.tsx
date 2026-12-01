import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import Performance from '../src/lessons/Performance';

it('compares row and callback identity for unrelated and dependent updates', () => {
  render(<Performance />);
  expect(screen.getAllByRole('cell', { name: '1000' })).toHaveLength(3);
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  click('保存当前 props');
  click('模拟一次心跳');
  click('比较 props');
  expect(screen.getByText('行数组相同，回调相同。')).toBeVisible();
  fireEvent.click(screen.getByLabelText('仅统计错误请求'));
  click('比较 props');
  expect(screen.getByText('行数组不同，回调相同。')).toBeVisible();
  expect(screen.getAllByRole('cell', { name: '100' })).toHaveLength(3);
  fireEvent.click(screen.getByLabelText('每次渲染复制数组并包装回调'));
  click('保存当前 props');
  click('模拟一次心跳');
  click('比较 props');
  expect(screen.getByText('行数组不同，回调不同。')).toBeVisible();
  click('auth');
  expect(screen.getByText(/选中服务 auth/)).toBeVisible();
});

it('profiles a heartbeat inside the table only when props change', () => {
  const profile = vi.spyOn(console, 'info').mockImplementation(() => {});
  try {
    render(<StrictMode><Performance /></StrictMode>);
    const heartbeat = screen.getByRole('button', { name: '模拟一次心跳' });
    profile.mockClear();
    fireEvent.click(heartbeat);
    expect(profile).toHaveBeenCalledWith('[React Profiler] 请求汇总', expect.any(Object));
    expect(profile).not.toHaveBeenCalledWith('[React Profiler] 服务子表', expect.any(Object));
    fireEvent.click(screen.getByLabelText('每次渲染复制数组并包装回调'));
    profile.mockClear();
    fireEvent.click(heartbeat);
    expect(profile).toHaveBeenCalledWith('[React Profiler] 请求汇总', expect.any(Object));
    expect(profile).toHaveBeenCalledWith('[React Profiler] 服务子表', expect.any(Object));
  } finally {
    profile.mockRestore();
  }
});

it('retains previous results until delivery, then supports switching back', async () => {
  render(<Performance />);
  const switchButton = screen.getByRole('button', { name: '切换查询范围' });
  const deliverButton = screen.getByRole('button', { name: '交付查询结果' });
  await act(async () => { fireEvent.click(switchButton); });
  expect(screen.getByText('当前目标为错误请求。')).toBeVisible();
  expect(screen.getByText('已显示全部请求，共 3000 条。')).toBeVisible();
  expect(screen.getByText('正在更新，保留上一次的结果。')).toBeVisible();
  await act(async () => { fireEvent.click(deliverButton); });
  expect(await screen.findByText('已显示错误请求，共 300 条。')).toBeVisible();
  await act(async () => { fireEvent.click(switchButton); });
  await act(async () => { fireEvent.click(deliverButton); });
  expect(await screen.findByText('已显示全部请求，共 3000 条。')).toBeVisible();
});
