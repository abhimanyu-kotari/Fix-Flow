const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  price: { type: Number, required: true, min: 0 },
  imageUrl: { type: String, required: true, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);
