import { Types } from 'mongoose'
import { notFound } from './errors'

export const assertId = (id: string, what = 'Item') => {
  if (!Types.ObjectId.isValid(id)) throw notFound(`${what} not found.`)
}
