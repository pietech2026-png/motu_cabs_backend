const express = require('express');
const router = express.Router();
const { 
    getPricingRules, 
    createPricingRule, 
    updatePricingRule,
    deletePricingRule,
    calculatePrice
} = require('../controllers/pricingRuleController');

router.get('/', getPricingRules);
router.post('/', createPricingRule);
router.post('/calculate', calculatePrice);

router.route('/:id')
    .put(updatePricingRule)
    .delete(deletePricingRule);

module.exports = router;
