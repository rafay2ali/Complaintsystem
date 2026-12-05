import mongoose from 'mongoose'

export const categories = ['Technical', 'Service', 'Billing', 'General', 'Other']
export const statuses = ['Pending', 'In Progress', 'Resolved']

const schema = new mongoose.Schema({
  trackingId: { type: String, required: true, unique: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, required: true, trim: true, maxlength: 4000 },
  category: { type: String, required: true, enum: categories },
  status: { type: String, enum: statuses, default: 'Pending' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  resolution: { type: String, trim: true, maxlength: 4000, default: '' },
}, { timestamps: true })

export default mongoose.model('Complaint', schema)
