const cron       = require('node-cron');
const PantryItem = require('../models/PantryItem');
const User       = require('../models/User');

// ── Runs every day at 8:00 AM ──
const startCronJobs = () => {

  cron.schedule('0 8 * * *', async () => {
    console.log('⏰ [CRON] Running daily pantry alerts...');
    try {
      await checkExpiryAlerts();
      await checkLowStockAlerts();
    } catch (err) {
      console.error('❌ [CRON] Error:', err.message);
    }
  });

  console.log('✅ Cron jobs started.');
};

// ── Check items expiring within their personal alertDays threshold ──
const checkExpiryAlerts = async () => {
  const today = new Date();

  // Find all pantry items with an expiry date set
  const items = await PantryItem.find({ expiryDate: { $exists: true, $ne: null } });

  for (const item of items) {
    const daysLeft = Math.ceil((new Date(item.expiryDate) - today) / (1000 * 60 * 60 * 24));

    if (daysLeft <= item.expiryAlertDays && daysLeft >= 0) {
      const message =
        daysLeft === 0
          ? `${item.name} expires TODAY. Use it or it will go to waste.`
          : `${item.name} expires in ${daysLeft} day${daysLeft > 1 ? 's' : ''}.`;

      // Push notification (avoid duplicates — check if same notification sent today)
      const user = await User.findById(item.user).select('notifications');
      const alreadySent = user.notifications.some(
        n =>
          n.type === 'expiry' &&
          n.message === message &&
          new Date(n.createdAt).toDateString() === today.toDateString()
      );

      if (!alreadySent) {
        await User.findByIdAndUpdate(item.user, {
          $push: {
            notifications: {
              type: 'expiry',
              message,
              link: '/pantry',
              createdAt: new Date(),
            },
          },
        });
      }

      // Mark item as expired if past date
      if (daysLeft <= 0 && !item.isExpired) {
        item.isExpired = true;
        await item.save();
      }
    }
  }

  console.log(`  ✔ Expiry check complete — ${items.length} items scanned.`);
};

// ── Check items below low-stock threshold ──
const checkLowStockAlerts = async () => {
  const lowItems = await PantryItem.find({
    lowStockThreshold: { $gt: 0 },
    $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
    isLow: false,   // only flag newly low items
  });

  for (const item of lowItems) {
    item.isLow = true;
    await item.save();

    await User.findByIdAndUpdate(item.user, {
      $push: {
        notifications: {
          type: 'lowStock',
          message: `${item.name} is running low — only ${item.quantity} ${item.unit} left.`,
          link: '/pantry',
          createdAt: new Date(),
        },
      },
    });
  }

  // Also un-flag items that have been restocked above threshold
  const restockedItems = await PantryItem.find({
    lowStockThreshold: { $gt: 0 },
    $expr: { $gt: ['$quantity', '$lowStockThreshold'] },
    isLow: true,
  });
  for (const item of restockedItems) {
    item.isLow = false;
    await item.save();
  }

  console.log(`  ✔ Low-stock check complete — ${lowItems.length} alerts sent.`);
};

module.exports = { startCronJobs };
