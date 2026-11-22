import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  subscriptionFindMany: vi.fn(),
  subscriptionFindFirst: vi.fn(),
  transactionFindFirst: vi.fn(),
  transactionFindMany: vi.fn(),
  priceChangeFindMany: vi.fn(),
}))

vi.mock('../src/core/db', () => ({
  prisma: {
    subscription: {
      findMany: mocks.subscriptionFindMany,
      findFirst: mocks.subscriptionFindFirst,
    },
    transaction: {
      findFirst: mocks.transactionFindFirst,
      findMany: mocks.transactionFindMany,
    },
    priceChange: {
      findMany: mocks.priceChangeFindMany,
    },
  },
}))

import { SubscriptionRepository } from '../src/modules/subscriptions/subscriptions.repository'

const MIN_TAKE = 24

const sub = {
  id: 'sub-1',
  userId: 'user-1',
  name: 'Adobe Creative Cloud',
  amount: 60.99,
  frequency: 'monthly',
  active: true,
  matchDescriptions: [] as string[],
  amountTolerance: 10,
  createdAt: new Date('2026-01-01'),
}

const payments = Array.from({ length: 18 }, (_, i) => ({
  id: `tx-${i}`,
  amount: -60.99,
  date: new Date(2026, i, 7),
  description: 'Adobe Creative Cloud',
}))

describe('SubscriptionRepository · historial de cobros', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.subscriptionFindMany.mockResolvedValue([sub])
    mocks.subscriptionFindFirst.mockResolvedValue(sub)
    mocks.transactionFindFirst.mockResolvedValue(payments[0])
    mocks.priceChangeFindMany.mockResolvedValue([])
    // El mock respeta el `take` para que el test detecte un límite bajo.
    mocks.transactionFindMany.mockImplementation(
      ({ take }: { take?: number } = {}) =>
        Promise.resolve(take ? payments.slice(0, take) : payments)
    )
  })

  it('findAll pide y devuelve más de 6 cobros recientes', async () => {
    const result = await SubscriptionRepository.findAll('user-1')

    expect(mocks.transactionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: expect.any(Number) })
    )
    expect(mocks.transactionFindMany.mock.calls[0][0].take).toBeGreaterThanOrEqual(MIN_TAKE)
    expect(result[0].recentTransactions.length).toBeGreaterThan(6)
  })

  it('findById pide y devuelve más de 6 cobros recientes', async () => {
    const result = await SubscriptionRepository.findById('user-1', 'sub-1')

    expect(mocks.transactionFindMany.mock.calls[0][0].take).toBeGreaterThanOrEqual(MIN_TAKE)
    expect(result?.recentTransactions.length).toBeGreaterThan(6)
  })
})
