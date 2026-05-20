require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const CarCategory = require('./models/CarCategory');
const Booking = require('./models/Booking');
const PricingRule = require('./models/PricingRule');
const GlobalSetting = require('./models/GlobalSetting');

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/motu_cabs_db');
        console.log('Connected to DB for seeding...');

        // Clear existing data
        await User.deleteMany();
        await CarCategory.deleteMany();
        await Booking.deleteMany();
        await PricingRule.deleteMany();
        await GlobalSetting.deleteMany();

        // Seed Users
        await User.create([
            { name: 'Rahul Sharma', email: 'rahul@example.com', phone: '+91 9876543210', status: 'Active' },
            { name: 'Priya Verma', email: 'priya@example.com', phone: '+91 8765432109', status: 'Active' },
            { name: 'Amit Patel', email: 'amit@example.com', phone: '+91 7654321098', status: 'Suspended' }
        ]);
        console.log('Users seeded');

        // Seed Car Categories
        await CarCategory.create([
            { name: '13 Seater', displayName: '13 Seater Traveller', seater: 13, baseFare: 100, perKmRate: 20 },
            { name: '17 Seater', displayName: '17 Seater Traveller', seater: 17, baseFare: 120, perKmRate: 25 },
            { name: '25 Seater', displayName: '25 Seater Traveller', seater: 25, baseFare: 150, perKmRate: 30 }
        ]);
        console.log('Car Categories seeded');

        // Seed Pricing Rules
        await PricingRule.create([
            { rideType: 'Oneway', scope: 'State', state: 'Maharashtra', category: '13 Seater', baseFare: 120, perKmRate: 22 },
            { rideType: 'Oneway', scope: 'State', state: 'Maharashtra', category: '17 Seater', baseFare: 140, perKmRate: 27 },
            { rideType: 'Oneway', scope: 'State', state: 'Maharashtra', category: '25 Seater', baseFare: 170, perKmRate: 32 }
        ]);
        console.log('Pricing Rules seeded');

        // Seed Global Settings
        await GlobalSetting.create([
            { key: 'globalMultiplier', value: 1.0 },
            { key: 'advancePercentage', value: 20 }
        ]);
        console.log('Global Settings seeded');

        // Seed Bookings with the new schema
        await Booking.create([
            {
                bookingId: 'TX7890BC',
                customerName: 'Rahul Sharma',
                customerMobile: '+91 9876543210',
                customerEmail: 'rahul@example.com',
                serviceType: 'Outstation oneway',
                state: 'Maharashtra',
                pickupAddress: 'Mumbai Airport Terminal 2',
                dropAddress: 'Lonavala Center Square',
                pickupDate: '2026-05-15',
                pickupTime: '10:00',
                vehicleCategory: '13 Seater',
                seater: 13,
                fare: 2500,
                advance: 500,
                dueFare: 2000,
                extraKm: '15',
                extraHour: '100',
                waitingCharges: '50',
                nightAllowance: '250',
                status: 'Confirmed',
                allocateOurPilot: true
            },
            {
                bookingId: 'TX1234XY',
                customerName: 'Priya Verma',
                customerMobile: '+91 8765432109',
                serviceType: 'Airport',
                state: 'Karnataka',
                pickupAddress: 'Indiranagar 100ft Road, Bangalore',
                dropAddress: 'Kempegowda International Airport',
                pickupDate: '2026-05-16',
                pickupTime: '04:30',
                vehicleCategory: '17 Seater',
                seater: 17,
                fare: 1200,
                advance: 200,
                dueFare: 1000,
                status: 'Pending',
                allocateOurPilot: false
            }
        ]);
        console.log('Bookings seeded with new schema');

        console.log('Seeding completed successfully');
        process.exit();
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
};

seedData();

