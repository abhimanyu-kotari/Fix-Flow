const express = require('express');
const {
  getWorkspaceProductAllowance,
  listWorkspaceProducts,
  createWorkspaceProduct,
  updateWorkspaceProduct,
  deleteWorkspaceProduct
} = require('../services/productService');
const { authenticateRepairer } = require('../middleware/auth');

const router = express.Router();

// All shop product routes require repairer authentication
router.use(authenticateRepairer);

/**
 * List workspace display products with plan allowance metadata
 * GET /api/products
 */
router.get('/', async (req, res) => {
  try {
    const [products, allowance] = await Promise.all([
      listWorkspaceProducts(req.workspaceId),
      getWorkspaceProductAllowance(req.workspaceId)
    ]);
    res.json({
      success: true,
      count: products.length,
      maxProducts: allowance.maxProducts,
      isLocked: allowance.isLocked,
      planId: allowance.planId,
      products
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Create a new display product (enforces plan tier product limits)
 * POST /api/products
 */
router.post('/', async (req, res) => {
  try {
    const { name, price, imageUrl, image_url } = req.body;
    const product = await createWorkspaceProduct(req.workspaceId, {
      name,
      price,
      imageUrl: imageUrl || image_url
    });
    res.status(201).json({
      success: true,
      message: 'Product added to your shop display.',
      product
    });
  } catch (err) {
    const isLocked = err.code === 'PLAN_FEATURE_LOCKED' || err.code === 'PLAN_LIMIT_EXCEEDED';
    res.status(isLocked ? 403 : 400).json({
      success: false,
      code: err.code || 'INVALID_REQUEST',
      error: err.message
    });
  }
});

/**
 * Update a display product
 * PATCH /api/products/:id
 */
router.patch('/:id', async (req, res) => {
  try {
    const { name, price, imageUrl, image_url } = req.body;
    const product = await updateWorkspaceProduct(req.workspaceId, req.params.id, {
      name,
      price,
      imageUrl: imageUrl !== undefined ? imageUrl : image_url
    });
    res.json({
      success: true,
      message: 'Product updated successfully.',
      product
    });
  } catch (err) {
    const isNotFound = err.message.includes('not found');
    res.status(isNotFound ? 404 : 400).json({ success: false, error: err.message });
  }
});

/**
 * Delete a display product
 * DELETE /api/products/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const result = await deleteWorkspaceProduct(req.workspaceId, req.params.id);
    res.json(result);
  } catch (err) {
    const isNotFound = err.message.includes('not found');
    res.status(isNotFound ? 404 : 400).json({ success: false, error: err.message });
  }
});

module.exports = router;
