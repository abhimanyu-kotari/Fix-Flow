/**
 * Configurable SaaS Plan Definitions for FixFlow
 * 
 * Rules & Requirements:
 * - Free: ₹0/month, 1 owner account (no additional staff), 1 branch,
 *   core repair management, customer tracking, up to 30 tickets/month (Sell Products locked).
 * - Starter: ₹199/month, unlimited tickets, up to 3 staff accounts, 5 display products, basic reports, SMS alerts.
 * - Pro: ₹499/month, up to 10 staff accounts, 25 display products (20+), inventory, Repair Passport, advanced reports.
 * - Business: ₹999/month, multiple branches (up to 5), 25 staff accounts, 50 display products, advanced analytics, priority support.
 */

const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    priceMonthlyInr: 0,
    maxStaff: 1, // Owner account only
    maxBranches: 1,
    maxProducts: 0, // Sell Products locked on Free tier
    unlimitedTickets: false,
    maxTicketsPerMonth: 30,
    features: {
      coreRepairManagement: true,
      customerTracking: true,
      displayProducts: false,
      basicReports: false,
      smsNotifications: false,
      inventoryManagement: false,
      repairPassport: false,
      advancedReports: false,
      multiBranch: false,
      advancedAnalytics: false
    },
    description: 'Essential repair tracking and customer identity for independent solo repairers.'
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    priceMonthlyInr: 199,
    maxStaff: 3,
    maxBranches: 1,
    maxProducts: 5,
    unlimitedTickets: true,
    maxTicketsPerMonth: null,
    features: {
      coreRepairManagement: true,
      customerTracking: true,
      displayProducts: true,
      basicReports: true,
      smsNotifications: true,
      inventoryManagement: false,
      repairPassport: false,
      advancedReports: false,
      multiBranch: false,
      advancedAnalytics: false
    },
    description: 'Ideal for small repair shops with up to 3 technicians needing team coordination.'
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthlyInr: 499,
    maxStaff: 10,
    maxBranches: 1,
    maxProducts: 25,
    unlimitedTickets: true,
    maxTicketsPerMonth: null,
    features: {
      coreRepairManagement: true,
      customerTracking: true,
      displayProducts: true,
      basicReports: true,
      smsNotifications: true,
      inventoryManagement: true,
      repairPassport: true,
      advancedReports: true,
      multiBranch: false,
      advancedAnalytics: false
    },
    description: 'Complete workshop platform with parts inventory, Repair Passport, and advanced reporting.'
  },
  business: {
    id: 'business',
    name: 'Business',
    priceMonthlyInr: 999,
    maxStaff: 25,
    maxBranches: 5,
    maxProducts: 50,
    unlimitedTickets: true,
    maxTicketsPerMonth: null,
    features: {
      coreRepairManagement: true,
      customerTracking: true,
      displayProducts: true,
      basicReports: true,
      smsNotifications: true,
      inventoryManagement: true,
      repairPassport: true,
      advancedReports: true,
      multiBranch: true,
      advancedAnalytics: true
    },
    description: 'High-volume repair franchises with multi-branch management and deep business analytics.'
  }
};

/**
 * Get plan details by ID (defaults to 'free')
 * @param {string} planId 
 */
function getPlan(planId) {
  const normalizedId = (planId || 'free').toLowerCase();
  return PLANS[normalizedId] || PLANS.free;
}

/**
 * Validate whether a plan identifier exists
 * @param {string} planId 
 */
function isValidPlan(planId) {
  if (!planId) return false;
  return Boolean(PLANS[planId.toLowerCase()]);
}

/**
 * Check if a plan grants access to a specific feature flag
 * @param {string} planId 
 * @param {string} featureKey 
 */
function hasFeature(planId, featureKey) {
  const plan = getPlan(planId);
  return Boolean(plan.features && plan.features[featureKey]);
}

/**
 * Check if current staff count is within the plan allowance
 * @param {string} planId 
 * @param {number} currentStaffCount 
 */
function canAddStaff(planId, currentStaffCount) {
  const plan = getPlan(planId);
  return currentStaffCount < plan.maxStaff;
}

/**
 * Check if current branch count is within the plan allowance
 * @param {string} planId 
 * @param {number} currentBranchCount 
 */
function canAddBranch(planId, currentBranchCount) {
  const plan = getPlan(planId);
  return currentBranchCount < plan.maxBranches;
}

/**
 * Check if current display product count is within the plan allowance
 * @param {string} planId
 * @param {number} currentProductCount
 */
function canAddProduct(planId, currentProductCount) {
  const plan = getPlan(planId);
  return currentProductCount < (plan.maxProducts || 0);
}

module.exports = {
  PLANS,
  getPlan,
  isValidPlan,
  hasFeature,
  canAddStaff,
  canAddBranch,
  canAddProduct
};
