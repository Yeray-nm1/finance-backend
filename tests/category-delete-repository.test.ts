import { beforeEach, describe, expect, it, vi } from 'vitest'

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    category: { findMany: vi.fn(), count: vi.fn(), delete: vi.fn() },
    transaction: { updateMany: vi.fn() },
    budget: { deleteMany: vi.fn() },
    monthlyBudget: { findMany: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  },
}))

vi.mock('../src/core/db', () => ({ prisma: prismaMock }))

import { CategoryRepository } from '../src/modules/categories/categories.repository'

beforeEach(() => {
  vi.clearAllMocks()
  prismaMock.$transaction.mockImplementation(async (fn: (tx: typeof prismaMock) => Promise<unknown>) => fn(prismaMock))
  prismaMock.category.findMany.mockResolvedValue([])
  prismaMock.category.count.mockResolvedValue(0)
  prismaMock.category.delete.mockResolvedValue({ id: 'cat-1' })
  prismaMock.transaction.updateMany.mockResolvedValue({ count: 3 })
  prismaMock.budget.deleteMany.mockResolvedValue({ count: 0 })
  prismaMock.monthlyBudget.findMany.mockResolvedValue([])
})

describe('categorías: repositorio', () => {
  it('el listado incluye el número de movimientos de cada categoría', async () => {
    prismaMock.category.findMany.mockResolvedValue([
      { id: 'cat-1', name: 'Comida', type: 'needs', _count: { transactions: 3 } },
    ])

    const result = await CategoryRepository.findAll('u1')

    expect(result).toEqual([
      { id: 'cat-1', name: 'Comida', type: 'needs', transactionCount: 3 },
    ])
    expect(prismaMock.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ include: { _count: { select: { transactions: true } } } })
    )
  })

  it('el listado paginado también incluye el número de movimientos', async () => {
    prismaMock.category.findMany.mockResolvedValue([
      { id: 'cat-1', name: 'Comida', type: 'needs', _count: { transactions: 2 } },
    ])

    const result = await CategoryRepository.findAll('u1', { page: 1, limit: 10 })

    expect(result).toEqual(
      expect.objectContaining({
        items: [{ id: 'cat-1', name: 'Comida', type: 'needs', transactionCount: 2 }],
      })
    )
  })

  it('mueve los movimientos a la categoría destino', async () => {
    await CategoryRepository.delete('u1', 'cat-1', 'cat-2')

    expect(prismaMock.transaction.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', categoryId: 'cat-1' },
      data: { categoryId: 'cat-2' },
    })
  })

  it('deja los movimientos sin categoría si no hay destino', async () => {
    await CategoryRepository.delete('u1', 'cat-1')

    expect(prismaMock.transaction.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', categoryId: 'cat-1' },
      data: { categoryId: null },
    })
  })
})
