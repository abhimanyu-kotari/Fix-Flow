const mongoose = require('mongoose');
const { Product, RepairTicket, Subscription } = require('../models');
const { getPlan } = require('../config/plans');

async function getWorkspaceProductAllowance(workspaceId) {
  const sub = await Subscription.findOne({ workspace: workspaceId });
  const planId = sub ? sub.planId : 'free';
  const plan = getPlan(planId);
  return {
    planId: plan.id,
    planName: plan.name,
    maxProducts: plan.maxProducts || 0,
    isLocked: (plan.maxProducts || 0) <= 0
  };
}

function formatProduct(p) {
  const ws = p.workspace && typeof p.workspace === 'object' && p.workspace._id ? p.workspace : null;
  return {
    id: p._id.toString(),
    workspace_id: ws ? ws._id.toString() : (p.workspace ? p.workspace.toString() : null),
    shop_name: ws ? ws.name : undefined,
    shop_phone: ws ? ws.phone : undefined,
    shop_address: ws ? ws.address : undefined,
    name: p.name,
    price: p.price,
    image_url: p.imageUrl,
    created_at: p.createdAt,
    updated_at: p.updatedAt
  };
}

function validateProductFields({ name, price, imageUrl }, { partial = false } = {}) {
  const clean = {};

  if (!partial || name !== undefined) {
    if (!name || typeof name !== 'string' || !name.trim()) {
      throw new Error('Product name is required.');
    }
    clean.name = name.trim();
  }

  if (!partial || price !== undefined) {
    const numPrice = Number(price);
    if (price === '' || price === null || price === undefined || Number.isNaN(numPrice) || numPrice < 0) {
      throw new Error('Product price must be a valid non-negative number.');
    }
    clean.price = numPrice;
  }

  if (!partial || imageUrl !== undefined) {
    if (!imageUrl || typeof imageUrl !== 'string' || !imageUrl.trim()) {
      throw new Error('Product image is required.');
    }
    const trimmed = imageUrl.trim();
    const isValidDataImg = /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(trimmed);
    const isValidHttpUrl = /^https?:\/\/.+/.test(trimmed) || trimmed.startsWith('/');
    if (!isValidDataImg && !isValidHttpUrl) {
      throw new Error('Please upload a valid image or provide a valid image URL.');
    }
    clean.imageUrl = trimmed;
  }

  return clean;
}

async function listWorkspaceProducts(workspaceId) {
  const products = await Product.find({ workspace: workspaceId }).sort({ createdAt: 1 });
  return products.map(formatProduct);
}

async function createWorkspaceProduct(workspaceId, payload) {
  const allowance = await getWorkspaceProductAllowance(workspaceId);
  if (allowance.isLocked) {
    const err = new Error(
      `Plan Feature Locked: Sell Products is locked on the ${allowance.planName} plan. Upgrade to Starter (5 products), Pro (25 products), or Business (50 products) to display products.`
    );
    err.code = 'PLAN_FEATURE_LOCKED';
    throw err;
  }

  const existingCount = await Product.countDocuments({ workspace: workspaceId });
  if (existingCount >= allowance.maxProducts) {
    const err = new Error(
      `Plan Limit Reached: Your ${allowance.planName} plan allows up to ${allowance.maxProducts} display products. Please upgrade your plan to add more products.`
    );
    err.code = 'PLAN_LIMIT_EXCEEDED';
    throw err;
  }

  const clean = validateProductFields(payload);
  const created = await Product.create({
    workspace: workspaceId,
    name: clean.name,
    price: clean.price,
    imageUrl: clean.imageUrl
  });

  return formatProduct(created);
}

async function updateWorkspaceProduct(workspaceId, productId, updates) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new Error('Product not found in this workspace.');
  }

  const product = await Product.findOne({ _id: productId, workspace: workspaceId });
  if (!product) {
    throw new Error('Product not found in this workspace.');
  }

  const clean = validateProductFields(updates, { partial: true });
  if (clean.name !== undefined) product.name = clean.name;
  if (clean.price !== undefined) product.price = clean.price;
  if (clean.imageUrl !== undefined) product.imageUrl = clean.imageUrl;

  await product.save();
  return formatProduct(product);
}

async function deleteWorkspaceProduct(workspaceId, productId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new Error('Product not found in this workspace.');
  }

  const product = await Product.findOne({ _id: productId, workspace: workspaceId });
  if (!product) {
    throw new Error('Product not found in this workspace.');
  }

  await Product.deleteOne({ _id: productId, workspace: workspaceId });
  return {
    success: true,
    deletedId: productId,
    message: 'Product removed successfully.'
  };
}

/**
 * Privacy-scoped lookup: only return products from repair shops where the verified
 * customer actually has at least one repair ticket.
 */
async function listCustomerShopProducts(customerId) {
  const workspaceIds = await RepairTicket.distinct('workspace', { customer: customerId });
  if (!workspaceIds || workspaceIds.length === 0) {
    return [];
  }

  // Only include shops whose active subscription plan unlocks Display Products (Starter/Pro/Business)
  const subs = await Subscription.find({ workspace: { $in: workspaceIds } });
  const unlockedWorkspaceIds = subs
    .filter((s) => (getPlan(s.planId).maxProducts || 0) > 0)
    .map((s) => s.workspace);

  if (unlockedWorkspaceIds.length === 0) {
    return [];
  }

  const products = await Product.find({ workspace: { $in: unlockedWorkspaceIds } })
    .populate('workspace', 'name phone address')
    .sort({ createdAt: 1 });

  return products.map(formatProduct);
}

module.exports = {
  getWorkspaceProductAllowance,
  listWorkspaceProducts,
  createWorkspaceProduct,
  updateWorkspaceProduct,
  deleteWorkspaceProduct,
  listCustomerShopProducts
};
