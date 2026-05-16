const Booking = require('../models/Booking');

// @desc    Get all bookings
// @route   GET /api/bookings
exports.getBookings = async (req, res) => {
    try {
        const bookings = await Booking.find().sort({ createdAt: -1 });
        res.status(200).json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create new booking
// @route   POST /api/bookings
exports.createBooking = async (req, res) => {
    try {
        const booking = await Booking.create(req.body);
        res.status(201).json(booking);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// @desc    Update booking (status or general fields)
// @route   PATCH /api/bookings/:id
exports.updateBookingStatus = async (req, res) => {
    try {
        const booking = await Booking.findByIdAndUpdate(
            req.params.id, 
            { $set: req.body }, 
            { new: true, runValidators: true }
        );
        if (!booking) return res.status(404).json({ message: 'Booking not found' });
        res.status(200).json(booking);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};


// @desc    Calculate estimated fare
// @route   POST /api/bookings/calculate-fare
exports.calculateFare = async (req, res) => {
    const { distance, category, state, city } = req.body;
    try {
        const CarCategory = require('../models/CarCategory');
        const PricingRule = require('../models/PricingRule');
        const GlobalSetting = require('../models/GlobalSetting');

        // Get base rates from category
        const cat = await CarCategory.findOne({ name: category });
        if (!cat) return res.status(404).json({ message: 'Category not found' });

        let baseFare = cat.baseFare;
        let perKmRate = cat.perKmRate;

        // Check for specific pricing rules (City first, then State)
        let rule = null;
        if (city) {
            rule = await PricingRule.findOne({ scope: 'City', city, category });
        }
        if (!rule && state) {
            rule = await PricingRule.findOne({ scope: 'State', state, category });
        }

        if (rule) {
            baseFare = rule.baseFare;
            perKmRate = rule.perKmRate;
        }

        // Apply global multiplier
        const multiplierSetting = await GlobalSetting.findOne({ key: 'globalMultiplier' });
        const multiplier = multiplierSetting ? multiplierSetting.value : 1.0;

        const totalFare = (baseFare + (distance * perKmRate)) * multiplier;

        res.status(200).json({
            baseFare,
            perKmRate,
            distance,
            multiplier,
            totalFare: Math.round(totalFare)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
