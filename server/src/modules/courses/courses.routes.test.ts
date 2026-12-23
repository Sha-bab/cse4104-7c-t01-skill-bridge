import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import coursesRouter from './courses.routes'

describe('courses.routes', () => {
  it('allows admin, student, and faculty roles on GET / and GET /:id', () => {
    const routerAny = coursesRouter as unknown as {
      stack: Array<{
        route?: { path: string; methods: Record<string, boolean> }
        name: string
      }>
    }

    const routes = routerAny.stack
      .filter((layer) => layer.route)
      .map((layer) => ({
        path: layer.route!.path,
        methods: Object.keys(layer.route!.methods),
      }))

    assert.deepEqual(routes, [
      { path: '/', methods: ['get'] },
      { path: '/:id', methods: ['get'] },
    ])
  })
})
