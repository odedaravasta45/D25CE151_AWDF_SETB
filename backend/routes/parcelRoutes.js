const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Parcel = require('../models/Parcel');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.body.originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational' });
    }
    const customer = await Customer.findById(req.user.id).select('email');
    if (!customer) return res.status(401).json({ success: false, message: 'Customer account no longer exists' });

    const weightKg = req.body.weightKg;
    const multiplier = req.body.serviceType === 'express' ? 1.5 : 1;
    const charge = Math.round((50 + 20 * weightKg) * multiplier);
    const trackingId = `SP${Date.now()}${crypto.randomInt(1000, 10000)}`;
    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: req.body.destinationCity.trim(),
      weightKg,
      serviceType: req.body.serviceType || 'standard',
      charge
    });

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer.email
    });
    return res.status(201).json({ success: true, data: parcel });
  } catch (error) {
    return next(error);
  }
});

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');
    return res.json({ success: true, data: parcels });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });
    if (String(parcel.customerId) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own parcels' });
    }
    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
    }
    parcel.status = 'cancelled';
    await parcel.save();
    return res.json({ success: true, data: parcel });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcelIdentifier = req.params.id.trim();
    let parcel = await Parcel.findOne({ trackingId: parcelIdentifier });
    if (!parcel && mongoose.isValidObjectId(parcelIdentifier)) {
      parcel = await Parcel.findById(parcelIdentifier);
    }
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });
    const currentIndex = FLOW.indexOf(parcel.status);
    const nextIndex = FLOW.indexOf(req.body.status);
    if (parcel.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cancelled parcels cannot be advanced' });
    }
    if (currentIndex === FLOW.length - 1) {
      return res.status(400).json({ success: false, message: 'Delivered parcels cannot be advanced further' });
    }
    if (currentIndex < 0 || nextIndex !== currentIndex + 1) {
      const expectedStatus = FLOW[currentIndex + 1].replaceAll('-', ' ');
      return res.status(400).json({ success: false, message: `Choose the next status: ${expectedStatus}` });
    }
    parcel.status = req.body.status;
    await parcel.save();
    return res.json({ success: true, data: parcel });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
