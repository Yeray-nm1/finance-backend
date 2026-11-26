import { beforeEach, describe, expect, it, vi } from 'vitest'

const { prismaMock, serviceMock } = vi.hoisted(() => ({
  prismaMock: {
    subscription: { create: vi.fn(), update: vi.fn() },
  },
  serviceMock: { create: vi.fn(), update: vi.fn() },
}))

vi.mock('../src/core/db', () => ({ prisma: prismaMock }))
vi.mock('../src/modules/subscriptions/subscriptions.service', () => ({
  SubscriptionService: serviceMock,
}))

import { SubscriptionController } from '../src/modules/subscriptions/subscriptions.controller'
import { SubscriptionRepository } from '../src/modules/subscriptions/subscriptions.repository'

const baseBody = {
  name: 'Alquiler piso',
  amount: 650,
  frequency: 'monthly',
}

beforeEach(() => {
  vi.clearAllMocks()
  serviceMock.create.mockResolvedValue({ id: 'sub-1' })
  serviceMock.update.mockResolvedValue({ id: 'sub-1' })
  prismaMock.subscription.create.mockResolvedValue({ id: 'sub-1' })
  prismaMock.subscription.update.mockResolvedValue({ id: 'sub-1' })
})

describe('tipo de pago: suscripción / pago recurrente', () => {
  it('create pasa kind y estimated al servicio', async () => {
    const req = {
      userId: 'u1',
      body: { ...baseBody, kind: 'recurring', estimated: true },
    }
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }

    await SubscriptionController.create(req as never, res as never)

    expect(serviceMock.create).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ kind: 'recurring', estimated: true })
    )
  })

  it('create por defecto es suscripción no estimada', async () => {
    const req = { userId: 'u1', body: baseBody }
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }

    await SubscriptionController.create(req as never, res as never)

    expect(serviceMock.create).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ kind: 'subscription', estimated: false })
    )
  })

  it('create rechaza un kind desconocido', async () => {
    const req = { userId: 'u1', body: { ...baseBody, kind: 'otro' } }
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }

    await expect(SubscriptionController.create(req as never, res as never)).rejects.toThrow(
      /Invalid kind/
    )
  })

  it('update acepta kind y estimated', async () => {
    const req = {
      userId: 'u1',
      params: { id: 'sub-1' },
      body: { kind: 'recurring', estimated: true },
    }
    const res = { json: vi.fn() }

    await SubscriptionController.update(req as never, res as never)

    expect(serviceMock.update).toHaveBeenCalledWith(
      'u1',
      'sub-1',
      expect.objectContaining({ kind: 'recurring', estimated: true })
    )
  })

  it('el repositorio persiste kind y estimated al crear', async () => {
    await SubscriptionRepository.create('u1', {
      ...baseBody,
      frequency: 'monthly',
      kind: 'recurring',
      estimated: true,
    })

    expect(prismaMock.subscription.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ kind: 'recurring', estimated: true }),
    })
  })

  it('el repositorio persiste kind y estimated al actualizar', async () => {
    await SubscriptionRepository.update('u1', 'sub-1', {
      kind: 'recurring',
      estimated: true,
    })

    expect(prismaMock.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub-1', userId: 'u1' },
      data: { kind: 'recurring', estimated: true },
    })
  })
})
