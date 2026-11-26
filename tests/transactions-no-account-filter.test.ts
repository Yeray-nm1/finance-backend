import { beforeEach, describe, expect, it, vi } from 'vitest'

const { prismaMock, serviceMock } = vi.hoisted(() => ({
  prismaMock: {
    transaction: { findMany: vi.fn(), count: vi.fn() },
  },
  serviceMock: { getAll: vi.fn() },
}))

vi.mock('../src/core/db', () => ({ prisma: prismaMock }))
vi.mock('../src/modules/transactions/transactions.service', () => ({
  TransactionService: serviceMock,
}))

import { TransactionController } from '../src/modules/transactions/transactions.controller'
import { TransactionRepository } from '../src/modules/transactions/transactions.repository'

const NO_ACCOUNT_SENTINEL = '__no_account__'

beforeEach(() => {
  vi.clearAllMocks()
  prismaMock.transaction.findMany.mockResolvedValue([])
  prismaMock.transaction.count.mockResolvedValue(0)
  serviceMock.getAll.mockResolvedValue({ data: [], total: 0 })
})

describe('filtro de movimientos sin cuenta', () => {
  it('el controlador pasa accountIds al servicio', async () => {
    const req = { userId: 'u1', query: { accountIds: NO_ACCOUNT_SENTINEL } }
    const res = { json: vi.fn() }

    await TransactionController.getAll(req as never, res as never)

    expect(serviceMock.getAll).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ accountIds: NO_ACCOUNT_SENTINEL })
    )
  })

  it('el repositorio traduce el centinela a accountId nulo', async () => {
    await TransactionRepository.findWithFilters('u1', { accountIds: NO_ACCOUNT_SENTINEL })

    const where = prismaMock.transaction.findMany.mock.calls[0][0].where
    expect(where.AND).toContainEqual({ OR: [{ accountId: null }] })
    expect(prismaMock.transaction.count).toHaveBeenCalledWith({ where })
  })

  it('el repositorio combina «Sin cuenta» con cuentas reales', async () => {
    await TransactionRepository.findWithFilters('u1', {
      accountIds: `${NO_ACCOUNT_SENTINEL},acc-1`,
    })

    const where = prismaMock.transaction.findMany.mock.calls[0][0].where
    expect(where.AND).toContainEqual({
      OR: [{ accountId: null }, { accountId: 'acc-1' }],
    })
  })

  it('sin centinela conserva el filtro IN por cuentas', async () => {
    await TransactionRepository.findWithFilters('u1', { accountIds: 'acc-1,acc-2' })

    const where = prismaMock.transaction.findMany.mock.calls[0][0].where
    expect(where.AND).toContainEqual({ accountId: { in: ['acc-1', 'acc-2'] } })
  })
})
