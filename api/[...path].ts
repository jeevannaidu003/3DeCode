import { handle } from '../server/handlers.js'

// One catch-all function serves every /api route (keeps within the free plan's function limit).
export const GET = (request: Request) => handle(request)
export const POST = (request: Request) => handle(request)
export const PUT = (request: Request) => handle(request)
export const DELETE = (request: Request) => handle(request)
export const OPTIONS = (request: Request) => handle(request)
