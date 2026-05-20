const PricingRule = require('../models/PricingRule');
const CarCategory = require('../models/CarCategory');
const GlobalSetting = require('../models/GlobalSetting');

// @desc    Get all pricing rules
// @route   GET /api/pricing-rules
exports.getPricingRules = async (req, res) => {
    try {
        const rules = await PricingRule.find().sort({ createdAt: -1 });
        res.status(200).json(rules);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create new pricing rule
// @route   POST /api/pricing-rules
exports.createPricingRule = async (req, res) => {
    try {
        const rule = await PricingRule.create(req.body);
        res.status(201).json(rule);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Update pricing rule
// @route   PUT /api/pricing-rules/:id
exports.updatePricingRule = async (req, res) => {
    try {
        const rule = await PricingRule.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!rule) return res.status(404).json({ message: 'Rule not found' });
        res.status(200).json(rule);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Delete pricing rule
// @route   DELETE /api/pricing-rules/:id
exports.deletePricingRule = async (req, res) => {
    try {
        const rule = await PricingRule.findByIdAndDelete(req.params.id);
        if (!rule) return res.status(404).json({ message: 'Rule not found' });
        res.status(200).json({ message: 'Rule deleted' });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Calculate Price
// @route   POST /api/pricing-rules/calculate
exports.calculatePrice = async (req, res) => {
    try {
        const { rideType, sourceCity, destinationCity, category, distance, days, state } = req.body;
        
        // RideType from the frontend might come as 'Oneway', 'Roundtrip Same Day', or 'Multi-Day Roundtrip'.
        // Map it if necessary, but we store it as tripType in DB.
        let tripType = rideType;
        if (tripType === 'Roundtrip') {
            tripType = (days && days > 1) ? 'Multi-Day Roundtrip' : 'Roundtrip Same Day';
        }

        // 1. Get Global Multiplier
        const settings = await GlobalSetting.find();
        const multiplier = settings.find(s => s.key === 'globalMultiplier')?.value || 1.0;

        // 2. Find matching rule
        let rule = null;
        
        // Priority 1: City-wise
        if (sourceCity) {
            rule = await PricingRule.findOne({
                category,
                tripType,
                city: sourceCity,
                status: 'Active'
            });
        }

        // Priority 2: State-wise
        if (!rule && state) {
            rule = await PricingRule.findOne({
                category,
                tripType,
                state: state,
                status: 'Active'
            });
        }

        // Priority 3: Default (no city, no state)
        if (!rule) {
            rule = await PricingRule.findOne({
                category,
                tripType,
                city: { $in: [null, ''] },
                state: { $in: [null, ''] },
                status: 'Active'
            });
        }

        // Fallbacks
        if (!rule) {
            // Check for backward compatibility with rideType
            rule = await PricingRule.findOne({
                category,
                rideType,
                status: 'Active'
            });
        }

        let finalFare = 0;
        let details = {};

        if (rule) {
            const baseFare = rule.baseFare || 0;
            const perKm = rule.extraKmRate || rule.perKmRate || 0;
            const includedKm = rule.includedKm || 0;
            const perDayFare = rule.perDayFare || baseFare;
            
            let totalIncludedKm = 0;
            let tripDays = days || 1;

            if (tripType === 'Oneway' || tripType === 'Roundtrip Same Day') {
               totalIncludedKm = includedKm;
               let extraKm = distance > totalIncludedKm ? distance - totalIncludedKm : 0;
               finalFare = baseFare + (extraKm * perKm);
            } else if (tripType === 'Multi-Day Roundtrip') {
               totalIncludedKm = includedKm * tripDays;
               let extraKm = distance > totalIncludedKm ? distance - totalIncludedKm : 0;
               finalFare = (perDayFare * tripDays) + (extraKm * perKm);
            } else {
               totalIncludedKm = includedKm;
               let extraKm = distance > totalIncludedKm ? distance - totalIncludedKm : 0;
               finalFare = baseFare + (extraKm * perKm);
            }

            details = {
                type: tripType,
                baseFare: finalFare,
                perKm,
                includedKm: totalIncludedKm,
                perDayFare,
                pickupTime: rule.pickupTime,
                returnTimeLimit: rule.returnTimeLimit,
                nightCharge: rule.nightCharge,
                taxesIncluded: rule.taxesIncluded
            };
        } else {
            // Default Category Fallback
            const catData = await CarCategory.findOne({ name: category });
            if (!catData) return res.status(404).json({ message: 'Car Category and Pricing Rule not found' });
            finalFare = catData.baseFare * (days || 1);
            details = { type: 'Fallback', baseFare: finalFare, perKm: catData.perKmRate, includedKm: 300 * (days || 1) };
        }

        finalFare = finalFare * multiplier;

        res.json({
            fare: Math.round(finalFare),
            details,
            multiplier,
            appliedRule: rule ? rule._id : 'Default'
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
