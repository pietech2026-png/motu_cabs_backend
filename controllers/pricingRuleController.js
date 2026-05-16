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
        
        // 1. Get Global Multiplier
        const settings = await GlobalSetting.find();
        const multiplier = settings.find(s => s.key === 'globalMultiplier')?.value || 1.0;

        // 2. Find matching rule
        let rule = null;
        
        // Priority 1: Specific Route
        if (sourceCity && destinationCity) {
            rule = await PricingRule.findOne({
                rideType,
                category,
                sourceCity,
                destinationCity,
                status: 'Active'
            });
        }

        // Priority 2: City-wise
        if (!rule && sourceCity) {
            rule = await PricingRule.findOne({
                rideType,
                category,
                city: sourceCity,
                status: 'Active'
            });
        }

        // Priority 3: State-wise
        if (!rule && state) {
            rule = await PricingRule.findOne({
                rideType,
                category,
                state: state,
                status: 'Active'
            });
        }

        // 3. Get Default Category Pricing if no rule found
        const catData = await CarCategory.findOne({ name: category });
        if (!catData) return res.status(404).json({ message: 'Car Category not found' });

        // User specific rates mapping
        const defaultRates = {
            'hatchback': 10,
            'sedan': 13,
            'ertiga': 15,
            'suv': 15,
            'crysta': 20,
            'luxury': 20,
            'innova': 20
        };

        const categoryKey = category.toLowerCase().trim();
        const fallbackRate = defaultRates[categoryKey] || catData.perKmRate;
        let finalFare = 0;
        let details = {};

        console.log(`Calculating price for ${category} (${rideType}): Distance=${distance}, BaseFare=${rule ? rule.baseFare : catData.baseFare}, PerKm=${rule ? rule.perKmRate : fallbackRate}, Multiplier=${multiplier}`);

        if (rideType === 'Oneway') {
            if (rule && rule.fixedFare > 0) {
                finalFare = rule.fixedFare;
                details = { type: 'Fixed Route Price', base: finalFare };
            } else {
                const base = rule ? rule.baseFare : catData.baseFare;
                const perKm = rule ? rule.perKmRate : fallbackRate;
                finalFare = base + (distance * perKm);
                details = { type: 'Distance Based', base, perKm, distance };
            }
        } 
        else if (rideType === 'Roundtrip') {
            const perKm = rule ? rule.perKmRate : fallbackRate;
            const minKms = rule ? rule.minKmsPerDay : 250;
            const allowance = rule ? rule.driverAllowance : 250;
            
            const totalMinKms = minKms * (days || 1);
            const billableKms = Math.max(distance || 0, totalMinKms);
            
            finalFare = (billableKms * perKm) + (allowance * (days || 1));
            details = { type: 'Roundtrip', perKm, billableKms, allowance, days };
        }
        else if (rideType === 'Local') {
            // Find package or use defaults
            if (rule && rule.packages && rule.packages.length > 0) {
                // If package matches requested? (Logic depends on how user selects package)
                // For now, return all packages found in rule
                return res.json({ multiplier, rule, category: catData });
            } else {
                finalFare = catData.baseFare; // Dummy fallback
            }
        }

        // Apply global multiplier
        console.log(`Fare before multiplier: ${finalFare}`);
        finalFare = finalFare * multiplier;
        console.log(`Final Fare for ${category}: ${finalFare}`);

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
