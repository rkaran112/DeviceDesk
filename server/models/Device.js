import mongoose from 'mongoose';

export const CATEGORIES = ['Phone', 'Tablet', 'Laptop', 'Other'];

const deviceSchema = new mongoose.Schema(
  {
    assetId: { type: String, required: true, unique: true, immutable: true },
    name: {
      type: String,
      required: [true, 'Device name is required'],
      trim: true,
      maxlength: [80, 'Device name must be 80 characters or fewer'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: [40, 'Brand must be 40 characters or fewer'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Choose a valid category' },
    },
    serialNumber: {
      type: String,
      required: [true, 'Serial number is required'],
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: [60, 'Serial number must be 60 characters or fewer'],
    },
    underMaintenance: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Device', deviceSchema);
