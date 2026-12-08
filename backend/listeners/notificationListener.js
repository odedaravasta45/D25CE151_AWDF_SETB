const parcelEvents = require('../events/parcelEvents');

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  const timestamp = () => new Date().toISOString();
  try {
    console.log(`[NOTIFY] start ${timestamp()} trackingId=${trackingId} destination=${destinationCity} email=${email}`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(`[NOTIFY] done ${timestamp()} trackingId=${trackingId}`);
  } catch (error) {
    console.error(`[NOTIFY] failed ${timestamp()} trackingId=${trackingId}:`, error.message);
  }
});
