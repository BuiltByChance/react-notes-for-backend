import { marked } from 'marked'
import './styles.css'

// Only files bundled with this edition can be selected by the reader.
const files = import.meta.glob<string>([
  '/README.md', '/docs/*.md', '/src/main.tsx', '/src/lessons/*.tsx',
  '/src/ssr/*.tsx', '/server/*.ts', '/tests/*.{ts,tsx}',
], { eager: true, query: '?raw', import: 'default' })

const article = document.querySelector<HTMLElement>('#reading')!
const file = '/' + (new URLSearchParams(location.search).get('file') || 'README.md')
const readingLink = (name: string) => '/guide/?file=' + encodeURIComponent(name.slice(1))

function renderMarkdown(markdown: string) {
  article.innerHTML = marked.parse(markdown, { async: false })
  for (const anchor of article.querySelectorAll('a[href]')) {
    const href = anchor.getAttribute('href')!
    if (href === 'http://127.0.0.1:5173/') {
      anchor.setAttribute('href', '/')
    } else if (!/^(?:[a-z][a-z\d+.\-]*:|\/\/|#)/i.test(href)) {
      const target = new URL(href, new URL(file, location.origin))
      if (Object.hasOwn(files, target.pathname) || target.pathname === '/tests') {
        anchor.setAttribute('href', readingLink(target.pathname) + target.hash)
      }
    }
  }
}

function heading(title: string) {
  const element = document.createElement('h1')
  element.textContent = title
  article.append(element)
}

if (file === '/tests') {
  heading('配套测试源码')
  const list = document.createElement('ul')
  for (const name of Object.keys(files).filter(name => name.startsWith('/tests/')).sort()) {
    const link = document.createElement('a')
    link.href = readingLink(name)
    link.textContent = name.slice(7)
    const item = document.createElement('li')
    item.append(link)
    list.append(item)
  }
  article.append(list)
} else if (!Object.hasOwn(files, file)) {
  heading('本版未收录该文件')
} else if (file.endsWith('.md')) {
  renderMarkdown(files[file])
  const chapter = file.match(/^\/docs\/\d+-([\w-]+)\.md$/)?.[1]
  if (chapter) {
    const link = document.querySelector<HTMLAnchorElement>('#experiment-link')!
    link.href = '/#' + chapter
    link.textContent = '打开本章实验'
  }
} else {
  heading(file.slice(1))
  const code = document.createElement('code')
  code.textContent = files[file]
  const pre = document.createElement('pre')
  pre.append(code)
  article.append(pre)
}

document.title = article.querySelector('h1')?.textContent + ' · React 复习手册'
