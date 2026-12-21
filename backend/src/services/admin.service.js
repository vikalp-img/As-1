import { ORDER_STATUS } from '../constants/orderStatus.js';
import { ROLES } from '../constants/roles.js';
import { Order, Product, User } from '../models/index.js';

const REVENUE_STATUSES = [ORDER_STATUS.PAID, ORDER_STATUS.SHIPPED, ORDER_STATUS.DELIVERED];

export const getDashboardStats = async () => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const fourteenDaysAgo = new Date(startOfToday);
  fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);

  const [
    revenueAgg,
    ordersToday,
    totalOrders,
    totalUsers,
    topProducts,
    lowStockProducts,
    dailyRevenueAgg
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $in: REVENUE_STATUSES } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total' },
          paidOrderCount: { $sum: 1 }
        }
      }
    ]),
    Order.countDocuments({ createdAt: { $gte: startOfToday } }),
    Order.countDocuments(),
    User.countDocuments({ isActive: true, role: ROLES.CUSTOMER }),
    Order.aggregate([
      { $match: { status: { $in: REVENUE_STATUSES } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          unitsSold: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { unitsSold: -1, revenue: -1 } },
      { $limit: 5 }
    ]),
    Product.find({ isDeleted: false, stock: { $lt: 5 } })
      .populate('category', 'name')
      .select('name sku stock price category images')
      .sort({ stock: 1, name: 1 })
      .limit(20)
      .lean(),
    Order.aggregate([
      {
        $match: {
          status: { $in: REVENUE_STATUSES },
          createdAt: { $gte: fourteenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ])
  ]);

  // Fill in missing days so chart displays continuous 14-day series
  const dailyMap = new Map(dailyRevenueAgg.map((row) => [row._id, row]));
  const revenueTrend = [];
  for (let i = 0; i < 14; i += 1) {
    const day = new Date(fourteenDaysAgo);
    day.setUTCDate(fourteenDaysAgo.getUTCDate() + i);
    const key = day.toISOString().slice(0, 10);
    const row = dailyMap.get(key);
    revenueTrend.push({
      date: key,
      revenue: row?.revenue || 0,
      orders: row?.orders || 0
    });
  }

  return {
    totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    paidOrderCount: revenueAgg[0]?.paidOrderCount || 0,
    ordersToday,
    totalOrders,
    totalUsers,
    lowStockCount: lowStockProducts.length,
    topSellingProducts: topProducts,
    lowStockProducts,
    revenueTrend
  };
};
