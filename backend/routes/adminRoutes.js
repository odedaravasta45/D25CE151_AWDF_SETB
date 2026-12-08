const express = require('express');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/summary', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const [parcelCounts, customerCount, agentCount, hubCounts] = await Promise.all([
      Parcel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Customer.countDocuments({ role: 'customer' }),
      Customer.countDocuments({ role: 'agent' }),
      Hub.aggregate([{ $group: { _id: '$isOperational', count: { $sum: 1 } } }])
    ]);

    const statusCounts = Object.fromEntries(parcelCounts.map(({ _id, count }) => [_id, count]));
    const totalParcels = parcelCounts.reduce((total, item) => total + item.count, 0);
    const hubsByStatus = Object.fromEntries(hubCounts.map(({ _id, count }) => [String(_id), count]));

    return res.json({
      success: true,
      data: {
        totalParcels,
        customerCount,
        agentCount,
        operationalHubs: hubsByStatus.true || 0,
        closedHubs: hubsByStatus.false || 0,
        statusCounts
      }
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
