function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body;
  const errors = [];
  if (typeof destinationCity !== 'string' || !destinationCity.trim()) errors.push('destinationCity is required');
  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) errors.push('weightKg must be a number');
  else if (weightKg < 0.1 || weightKg > 30) errors.push('weightKg must be between 0.1 and 30');
  if (serviceType !== undefined && !['standard', 'express'].includes(serviceType)) errors.push('serviceType must be standard or express');
  if (!req.body.originHubId) errors.push('originHubId is required');
  if (errors.length) return res.status(400).json({ success: false, message: 'Invalid parcel details', details: errors });
  return next();
}

module.exports = validateParcel;
