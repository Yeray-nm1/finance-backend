import { beforeEach, describe, expect, it, vi } from 'vitest'

const { repoMock } = vi.hoisted(() => ({
  repoMock: {
    findAll: vi.fn(),
    findById: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('../src/modules/categories/categories.repository', () => ({
  CategoryRepository: repoMock,
}))

import { CategoryController } from '../src/modules/categories/categories.controller'
import { CategoryService } from '../src/modules/categories/categories.service'

beforeEach(() => {
  vi.clearAllMocks()
  repoMock.findAll.mockResolvedValue([])
  repoMock.findById.mockResolvedValue({ id: 'cat-1' })
  repoMock.delete.mockResolvedValue(undefined)
})

describe('categorías: eliminación con reasignación', () => {
  it('el controlador pasa targetCategoryId al servicio al eliminar', async () => {
    const req = {
      userId: 'u1',
      params: { id: 'cat-1' },
      body: { targetCategoryId: 'cat-2' },
    }
    const res = { status: vi.fn().mockReturnThis(), send: vi.fn() }

    await CategoryController.delete(req as never, res as never)

    expect(repoMock.delete).toHaveBeenCalledWith('u1', 'cat-1', 'cat-2')
    expect(res.status).toHaveBeenCalledWith(204)
  })

  it('eliminar sin destino pasa undefined al servicio', async () => {
    const req = { userId: 'u1', params: { id: 'cat-1' }, body: {} }
    const res = { status: vi.fn().mockReturnThis(), send: vi.fn() }

    await CategoryController.delete(req as never, res as never)

    expect(repoMock.delete).toHaveBeenCalledWith('u1', 'cat-1', undefined)
  })

  it('el servicio rechaza mover los movimientos a la misma categoría', async () => {
    repoMock.findById.mockResolvedValue({ id: 'cat-1' })

    await expect(CategoryService.delete('u1', 'cat-1', 'cat-1')).rejects.toThrow(/otra categoría/i)
    expect(repoMock.delete).not.toHaveBeenCalled()
  })

  it('el servicio verifica que la categoría destino existe', async () => {
    repoMock.findById
      .mockResolvedValueOnce({ id: 'cat-1' })
      .mockResolvedValueOnce(null)

    await expect(CategoryService.delete('u1', 'cat-1', 'cat-999')).rejects.toThrow()
    expect(repoMock.delete).not.toHaveBeenCalled()
  })

  it('el servicio pasa el destino válido al repositorio', async () => {
    repoMock.findById.mockResolvedValue({ id: 'cat-2' })

    await CategoryService.delete('u1', 'cat-1', 'cat-2')

    expect(repoMock.delete).toHaveBeenCalledWith('u1', 'cat-1', 'cat-2')
  })
})
