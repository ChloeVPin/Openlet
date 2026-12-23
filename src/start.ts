import { createCsrfMiddleware, createStart } from '@tanstack/react-start'
import { plainErrors, securityHeaders, setupCheck } from './lib/server/middleware'

export const startInstance = createStart(() => ({
  requestMiddleware: [
    securityHeaders,
    createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' }),
    setupCheck,
  ],
  functionMiddleware: [plainErrors],
}))
