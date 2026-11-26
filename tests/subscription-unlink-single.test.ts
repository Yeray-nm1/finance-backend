import { beforeEach, describe, expect, it, vi } from 'vitest'

const { prismaMock, serviceMock } = vi.hoisted(() => ({
  prismaMock: {
    subscription: { findFirst: vi.fn() },
    transaction: { updateMany: vi.fn() },
  },
  serviceMock: {
    getById: vi.fn(),
    unlinkTransaction: vi.fn(),
  },
}))

vi.mock('../src/core/db', () => ({ prisma: prismaMock }))
vi.mock('../src/modules/subscriptions/subscriptions.service', () => ({
  SubscriptionService: serviceMock,
}))

import { SubscriptionController } from '../src/modules/subscriptions/subscriptions.controller'
import { SubscriptionRepository } from '../src/modules/subscriptions/subscriptions.repository'

beforeEach(() => {
  vi.clearAllMocks()
  serviceMock.getById.mockResolvedValue({ id: 'sub-1' })
  serviceMock.unlinkTransaction.mockResolvedValue({ count: 1 })
  prismaMock.subscription.findFirst.mockResolvedValue({ id: 'sub-1' })
  prismaMock.transaction.updateMany.mockResolvedValue({ count: 1 })
})

describe('desvincular un pago concreto del historial', () => {
  it('el controlador pasa el transactionId al servicio', async () => {
    const req = {
      userId: 'u1',
      params: { id: 'sub-1' },
      body: { transactionId: 'tx-1' },
    }
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }

    await SubscriptionController.unlinkTransaction(req as never, res as never)

    expect(serviceMock.unlinkTransaction).toHaveBeenCalledWith('u1', 'sub-1', 'tx-1')
    expect(res.json).toHaveBeenCalledWith({ unlinked: 1 })
  })

  it('el controlador exige transactionId', async () => {
    const req = {
      userId: 'u1',
      params: { id: 'sub-1' },
      body: {},
    }
    const res = { json: vi.fn() }

    await expect(SubscriptionController.unlinkTransaction(req as never, res as never)).rejects.toThrow(
      /transactionId/i
    )
    expect(serviceMock.unlinkTransaction).not.toHaveBeenCalled()
  })

  it('el repositorio desvincula solo ese pago de esa suscripción', async () => {
    await SubscriptionRepository.unlinkTransaction('u1', 'sub-1', 'tx-1')

    expect(prismaMock.transaction.updateMany).toHaveBeenCalledWith({
      where: { id: 'tx-1', userId: 'u1', subscriptionId: 'sub-1' },
      data: { subscriptionId: null },
    })
  })
})
