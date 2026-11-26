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
  name: 'Disney+',
  amount: 8.99,
  frequency: 'monthly',
}

beforeEach(() => {
  vi.clearAllMocks()
  serviceMock.create.mockResolvedValue({ id: 'sub-1' })
  serviceMock.update.mockResolvedValue({ id: 'sub-1' })
  prismaMock.subscription.create.mockResolvedValue({ id: 'sub-1' })
  prismaMock.subscription.update.mockResolvedValue({ id: 'sub-1' })
})

describe('próximo cobro editable', () => {
  it('create pasa nextChargeDate al servicio', async () => {
    const req = {
      userId: 'u1',
      body: { ...baseBody, nextChargeDate: '2026-12-12' },
    }
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }

    await SubscriptionController.create(req as never, res as never)

    expect(serviceMock.create).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ nextChargeDate: new Date('2026-12-12T00:00:00.000Z') })
    )
  })

  it('create sin nextChargeDate deja el valor por defecto', async () => {
    const req = { userId: 'u1', body: baseBody }
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }

    await SubscriptionController.create(req as never, res as never)

    expect(serviceMock.create).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ nextChargeDate: undefined })
    )
  })

  it('create rechaza una fecha inválida', async () => {
    const req = {
      userId: 'u1',
      body: { ...baseBody, nextChargeDate: 'no-es-una-fecha' },
    }
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }

    await expect(SubscriptionController.create(req as never, res as never)).rejects.toThrow(
      /nextChargeDate|fecha/i
    )
  })

  it('update pasa nextChargeDate al servicio', async () => {
    const req = {
      userId: 'u1',
      params: { id: 'sub-1' },
      body: { nextChargeDate: '2027-01-05' },
    }
    const res = { json: vi.fn() }

    await SubscriptionController.update(req as never, res as never)

    expect(serviceMock.update).toHaveBeenCalledWith(
      'u1',
      'sub-1',
      expect.objectContaining({ nextChargeDate: new Date('2027-01-05T00:00:00.000Z') })
    )
  })

  it('update rechaza una fecha inválida', async () => {
    const req = {
      userId: 'u1',
      params: { id: 'sub-1' },
      body: { nextChargeDate: '31/02/2027' },
    }
    const res = { json: vi.fn() }

    await expect(SubscriptionController.update(req as never, res as never)).rejects.toThrow(
      /nextChargeDate|fecha/i
    )
  })

  it('el repositorio persiste nextChargeDate al crear', async () => {
    const nextChargeDate = new Date('2026-12-12T00:00:00.000Z')

    await SubscriptionRepository.create('u1', {
      ...baseBody,
      frequency: 'monthly',
      nextChargeDate,
    })

    expect(prismaMock.subscription.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ nextChargeDate }),
    })
  })

  it('el repositorio persiste nextChargeDate al actualizar', async () => {
    const nextChargeDate = new Date('2027-01-05T00:00:00.000Z')

    await SubscriptionRepository.update('u1', 'sub-1', { nextChargeDate })

    expect(prismaMock.subscription.update).toHaveBeenCalledWith({
      where: { id: 'sub-1', userId: 'u1' },
      data: { nextChargeDate },
    })
  })
})
