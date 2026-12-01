import { useEffect, useState } from 'react'
import Rendering from './lessons/Rendering'
import Interaction from './lessons/Interaction'
import State from './lessons/State'
import Effects from './lessons/Effects'
import Async from './lessons/Async'
import Performance from './lessons/Performance'
import ServerRendering from './lessons/ServerRendering'

const chapters = [
  { id: 'rendering', title: '从数据到组件树', file: '01-rendering', Component: Rendering },
  { id: 'interaction', title: '事件、表单与状态快照', file: '02-interaction', Component: Interaction },
  { id: 'state', title: '状态归属与组件身份', file: '03-state', Component: State },
  { id: 'effects', title: '与外部系统同步', file: '04-effects', Component: Effects },
  { id: 'async', title: '异步提交与加载边界', file: '05-async', Component: Async },
  { id: 'performance', title: '渲染成本与更新优先级', file: '06-performance', Component: Performance },
  { id: 'ssr', title: '从 HTTP 响应到 hydration', file: '07-ssr', Component: ServerRendering },
]

function currentChapter() {
  return chapters.find((chapter) => chapter.id === window.location.hash.slice(1)) ?? chapters[0]
}

export default function App() {
  const [chapter, setChapter] = useState(currentChapter)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    function navigate() {
      setChapter(currentChapter())
      setAttempt(0)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  const { Component } = chapter
  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="book-title"><span lang="en">React</span> 复习手册</p>
        <nav aria-label="实验目录">
          {chapters.map((item, index) => (
            <a key={item.id} href={'#' + item.id} aria-current={chapter === item ? 'page' : undefined}>
              <span>{String(index + 1).padStart(2, '0')}</span>{item.title}
            </a>
          ))}
        </nav>
        <a className="repo-link" href="/guide/">笔记与源码目录</a>
      </aside>
      <main className="workspace">
        <header className="chapter-header">
          <h1>{chapter.title}</h1>
          <div className="chapter-tools">
            <a href={'/guide/?file=docs/' + chapter.file + '.md'}>阅读本章笔记</a>
            <button type="button" onClick={() => setAttempt((n) => n + 1)}>重置本章实验</button>
          </div>
        </header>
        <article className="experiments"><Component key={chapter.id + '-' + attempt} /></article>
      </main>
    </div>
  )
}
