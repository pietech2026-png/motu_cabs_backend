const mongoose = require('mongoose');

const pricingRuleSchema = new mongoose.Schema({
    tripType: {
        type: String,
        required: true,
        enum: ['Oneway', 'Roundtrip Same Day', 'Multi-Day Roundtrip', 'Roundtrip', 'Local', 'Airport']
    },
    rideType: { // Keep for backward compatibility
        type: String,
    },
    // For route-based (Oneway/Roundtrip)
    sourceCity: String,
    destinationCity: String,
    
    // For location-based (General state/city rules)
    state: String,
    city: String,

    category: {
        type: String,
        required: true
    },
    
    // Traveller Pricing Details
    baseFare: { type: Number, default: 0 },
    includedKm: { type: Number, default: 0 },
    extraKmRate: { type: Number, default: 0 },
    perDayFare: { type: Number, default: 0 },
    pickupTime: { type: String, default: '' },
    returnTimeLimit: { type: String, default: '' },
    nightCharge: { type: Number, default: 0 },
    taxesIncluded: { type: Boolean, default: false },

    // Old details
    perKmRate: { type: Number, default: 0 },
    fixedFare: { type: Number, default: 0 },
    minKmsPerDay: { type: Number, default: 250 },
    driverAllowance: { type: Number, default: 250 },
    nightAllowance: { type: Number, default: 250 },
    packages: [{ hours: Number, kms: Number, price: Number }],

    status: {
        type: String,
        enum: ['Active', 'Inactive'],
        default: 'Active'
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('PricingRule', pricingRuleSchema);
