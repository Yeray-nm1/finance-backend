import type { Response } from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/modules/auth/auth.service', () => ({
  AuthService: {
    register: vi.fn(),
    login: vi.fn(),
  },
}))

import { AuthController } from '../src/modules/auth/auth.controller'
import { AuthService } from '../src/modules/auth/auth.service'

const auth = vi.mocked(AuthService)

const session = {
  token: 'token-jwt',
  expiresAt: '2026-12-18T12:00:00.000Z',
  user: { id: 'u1', email: 'user@example.com', name: 'User' },
}

function fakeResponse() {
  const cookie = vi.fn()
  const json = vi.fn()
  const status = vi.fn(() => ({ json }))
  return { res: { cookie, json, status } as unknown as Response, cookie, json, status }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('token de sesión en el body (app móvil)', () => {
  it('CA-WI-1 login devuelve token y expiresAt y mantiene la cookie', async () => {
    auth.login.mockResolvedValue(session as never)
    const { res, cookie, json } = fakeResponse()

    await AuthController.login(
      { body: { email: 'user@example.com', password: 'Password123' } } as never,
      res
    )

    expect(json).toHaveBeenCalledWith({
      user: session.user,
      token: session.token,
      expiresAt: session.expiresAt,
    })
    expect(cookie).toHaveBeenCalledWith(
      'finance_token',
      session.token,
      expect.objectContaining({ httpOnly: true, sameSite: 'lax' })
    )
  })

  it('CA-WI-1 register devuelve token y expiresAt y mantiene la cookie', async () => {
    auth.register.mockResolvedValue(session as never)
    const { res, cookie, json, status } = fakeResponse()

    await AuthController.register(
      { body: { email: 'user@example.com', password: 'Password123' } } as never,
      res
    )

    expect(status).toHaveBeenCalledWith(201)
    expect(json).toHaveBeenCalledWith({
      user: session.user,
      token: session.token,
      expiresAt: session.expiresAt,
    })
    expect(cookie).toHaveBeenCalledWith('finance_token', session.token, expect.anything())
  })
})
