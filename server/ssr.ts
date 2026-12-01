import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import type { Connect, Plugin } from 'vite'
import QueueCard from '../src/ssr/QueueCard'

function render(template: string, url: URL) {
  const queue = url.searchParams.get('queue') === 'billing' ? 'billing' : 'mail'
  const html = renderToString(createElement(QueueCard, { queue }))
  return template.replace('__QUEUE__', queue).replace('<!--ssr-body-->', html)
}

function handle(loadTemplate: () => Promise<string>): Connect.NextHandleFunction {
  return async (request, response, next) => {
    const url = new URL(request.url ?? '/', 'http://localhost')
    if (!['/ssr', '/ssr/', '/ssr/index.html'].includes(url.pathname)) return next()
    try {
      const template = await loadTemplate()
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      response.end(render(template, url))
    } catch (error) {
      next(error)
    }
  }
}

export function queueSsr(): Plugin {
  return {
    name: 'queue-ssr-example',
    configureServer(server) {
      server.middlewares.use(handle(async () => {
        const template = await readFile(resolve(server.config.root, 'ssr/index.html'), 'utf8')
        return server.transformIndexHtml('/ssr/index.html', template)
      }))
    },
    configurePreviewServer(server) {
      const template = resolve(server.config.root, server.config.build.outDir, 'ssr/index.html')
      server.middlewares.use(handle(() => readFile(template, 'utf8')))
    },
  }
}
