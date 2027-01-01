const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    default: 0,
  },
});

const Counter = mongoose.model('Counter', counterSchema);

const getNextIncidentId = async () => {
  const year = new Date().getFullYear();
  const key = `incident-${year}`;
  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `INC-${year}-${String(counter.seq).padStart(4, '0')}`;
};

module.exports = { Counter, getNextIncidentId };
