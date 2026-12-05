import mongoose from 'mongoose'

export async function connectDatabase(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error('Set MONGO_URI before starting ResolveDesk.')
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
}
