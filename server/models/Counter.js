import mongoose from 'mongoose';

// Helper collection that remembers the last asset number used.
const counterSchema = new mongoose.Schema({
  _id: String,
  value: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

// $inc is atomic, so two devices added together never get the same number.
export async function nextAssetId() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'assetId' },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' }
  );
  return `DD-${String(counter.value).padStart(4, '0')}`;
}

export default Counter;
