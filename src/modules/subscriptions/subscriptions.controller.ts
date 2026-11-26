import { Request, Response } from 'express'
import { SubscriptionService } from './subscriptions.service'
import { requireFields, requireEnum } from '../../middlewares/validate.middleware'
import { BadRequestError } from '../../core/errors'
import { VALID_FREQUENCIES, VALID_SUBSCRIPTION_KINDS } from '../../utils/constants'

function parseNextChargeDate(value: unknown): Date | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BadRequestError('nextChargeDate debe tener el formato YYYY-MM-DD')
  }
  const parsed = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new BadRequestError('nextChargeDate no es una fecha válida')
  }
  return parsed
}

export const SubscriptionController = {
  async getAll(req: Request, res: Response) {
    const subscriptions = await SubscriptionService.getAll(req.userId)
    res.json(subscriptions)
  },

  async getById(req: Request, res: Response) {
    const subscription = await SubscriptionService.getById(req.userId, req.params.id as string as string)
    res.json(subscription)
  },

  async create(req: Request, res: Response) {
    requireFields(req.body, 'name', 'amount', 'frequency')
    const { name, amount, frequency, transactionId, kind, estimated, nextChargeDate } = req.body

    const subscription = await SubscriptionService.create(req.userId, {
      name,
      amount: parseFloat(String(amount)),
      frequency: requireEnum(frequency, VALID_FREQUENCIES, 'frequency'),
      kind: kind === undefined ? 'subscription' : requireEnum(kind, VALID_SUBSCRIPTION_KINDS, 'kind'),
      estimated: Boolean(estimated),
      nextChargeDate: parseNextChargeDate(nextChargeDate),
      transactionId,
    })
    res.status(201).json(subscription)
  },

  async update(req: Request, res: Response) {
    const { name, amount, frequency, matchDescriptions, active, kind, estimated, nextChargeDate } = req.body
    const data: Record<string, unknown> = {}
    if (name !== undefined) data.name = name
    if (amount !== undefined) data.amount = parseFloat(String(amount))
    if (frequency !== undefined) {
      data.frequency = requireEnum(frequency, VALID_FREQUENCIES, 'frequency')
    }
    if (matchDescriptions !== undefined) {
      data.matchDescriptions = Array.isArray(matchDescriptions) ? matchDescriptions : []
    }
    if (active !== undefined) data.active = Boolean(active)
    if (kind !== undefined) data.kind = requireEnum(kind, VALID_SUBSCRIPTION_KINDS, 'kind')
    if (estimated !== undefined) data.estimated = Boolean(estimated)
    if (nextChargeDate !== undefined) {
      data.nextChargeDate = parseNextChargeDate(nextChargeDate) ?? null
    }
    const subscription = await SubscriptionService.update(req.userId, req.params.id as string, data)
    res.json(subscription)
  },

  async delete(req: Request, res: Response) {
    await SubscriptionService.delete(req.userId, req.params.id as string)
    res.status(204).send()
  },

  async detect(req: Request, res: Response) {
    const candidates = await SubscriptionService.detectCandidates(req.userId)
    res.json({ candidates })
  },

  async saveDetected(req: Request, res: Response) {
    requireFields(req.body, 'candidates')
    const { candidates } = req.body
    const result = await SubscriptionService.saveDetected(req.userId, candidates)
    res.json(result)
  },

  async confirmMatch(req: Request, res: Response) {
    requireFields(req.body, 'description')
    const { description, transactionId } = req.body
    const subscription = await SubscriptionService.confirmMatch(
      req.userId,
      req.params.id as string,
      description,
      transactionId,
    )
    res.json(subscription)
  },

  async unlinkTransactions(req: Request, res: Response) {
    await SubscriptionService.unlinkTransactions(req.userId, req.params.id as string)
    res.status(200).json({ unlinked: true })
  },

  async unlinkTransaction(req: Request, res: Response) {
    requireFields(req.body, 'transactionId')
    const result = await SubscriptionService.unlinkTransaction(
      req.userId,
      req.params.id as string,
      req.body.transactionId,
    )
    res.status(200).json({ unlinked: result.count })
  },

  async dismissPriceChanges(req: Request, res: Response) {
    await SubscriptionService.dismissPriceChanges(req.userId, req.params.id as string)
    res.status(200).json({ dismissed: true })
  },

  async getConflicts(req: Request, res: Response) {
    const conflicts = await SubscriptionService.getConflicts(req.userId)
    res.json(conflicts)
  },

  async resolveConflict(req: Request, res: Response) {
    requireFields(req.body, 'subscriptionId')
    const { subscriptionId } = req.body
    await SubscriptionService.resolveConflict(req.userId, req.params.id as string, subscriptionId)
    res.status(200).json({ resolved: true })
  },
}
