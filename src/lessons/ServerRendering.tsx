export default function ServerRendering() {
  return (
    <>
      <section>
        <h2>读一遍原始响应</h2>
        <p>打开邮件队列，再查看网页源代码。搜索“邮件队列”，可以在 HTML 响应里找到名称和待处理数量 3。</p>
        <a href="/ssr/?queue=mail">打开邮件队列 →</a>
      </section>
      <section>
        <h2>让服务端快照响应点击</h2>
        <p>打开账单队列，点“处理一项”，数量仍为 8。点“接入 React”后再处理一项，数量变成 7。刷新页面会重新读取服务端的 8。</p>
        <a href="/ssr/?queue=billing">打开账单队列 →</a>
      </section>
    </>
  )
}
