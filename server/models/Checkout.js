import mongoose from 'mongoose';

function validEmail(email) {
  const [local, domain, ...extra] = email.split('@');
  if (!local || !domain || extra.length || local.length > 64) return false;
  const labels = domain.split('.');
  return /^[a-z0-9_+%'-]+(?:\.[a-z0-9_+%'-]+)*$/i.test(local)
    && labels.length > 1
    && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

const checkoutSchema = new mongoose.Schema(
  {
    deviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      required: [true, 'Select a device'],
    },
    employeeName: {
      type: String,
      required: [true, 'Employee name is required'],
      trim: true,
      maxlength: [80, 'Employee name must be 80 characters or fewer'],
    },
    employeeEmail: {
      type: String,
      required: [true, 'Employee email is required'],
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email must be 120 characters or fewer'],
      validate: [validEmail, 'Enter a valid email address'],
    },
    purpose: {
      type: String,
      required: [true, 'Purpose is required'],
      trim: true,
      maxlength: [300, 'Purpose must be 300 characters or fewer'],
    },
    checkoutDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: [true, 'Expected return date is required'] },
    returnDate: { type: Date, default: null },
    returnCondition: { type: String, enum: ['Good', 'Damaged'] },
    remarks: {
      type: String,
      trim: true,
      maxlength: [500, 'Remarks must be 500 characters or fewer'],
    },
    status: { type: String, enum: ['active', 'returned'], default: 'active' },
  },
  { timestamps: true }
);

// The rule that stops double checkouts: a deviceId may appear only once among
// records whose status is "active". Returned records are not in this index, so
// a device can still have any number of past checkouts.
checkoutSchema.index(
  { deviceId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
    name: 'one_active_checkout_per_device',
  }
);

export default mongoose.model('Checkout', checkoutSchema);
