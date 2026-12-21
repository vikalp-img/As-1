import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { AlertTriangle, IndianRupee, PackageCheck, ShoppingBag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, ErrorState, Skeleton } from '@/components/ui';
import { formatCurrency, getErrorMessage } from '@/lib/formatters';
import { adminApi } from '../api/adminApi';

function StatCard({ label, value, icon: Icon, hint }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</span>
        <span className="rounded-lg bg-brand-50 p-2 text-brand-600">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-2xl font-bold text-stone-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export default function AdminDashboardPage() {
  const statsQuery = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminApi.getStats
  });

  if (statsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (statsQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(statsQuery.error, 'Could not load dashboard metrics')}
        onRetry={() => statsQuery.refetch()}
      />
    );
  }

  const stats = statsQuery.data;
  const chartData = (stats.revenueTrend || []).map((day) => ({
    label: day.date.slice(5),
    revenueDollars: Number((day.revenue / 100).toFixed(2)),
    orders: day.orders
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total revenue"
          value={formatCurrency(stats.totalRevenue)}
          hint={`${stats.paidOrderCount} paid/fulfilled orders`}
          icon={IndianRupee}
        />
        <StatCard
          label="Orders today"
          value={stats.ordersToday}
          hint={`${stats.totalOrders} total orders`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Active customers"
          value={stats.totalUsers}
          hint="Verified accounts"
          icon={Users}
        />
        <StatCard
          label="Low stock items"
          value={stats.lowStockCount}
          hint="Products with < 5 units"
          icon={AlertTriangle}
        />
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="text-base font-semibold text-stone-900">Revenue (last 14 days)</h2>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#78716c' }} />
              <YAxis
                tick={{ fontSize: 12, fill: '#78716c' }}
                tickFormatter={(val) => `₹${val}`}
              />
              <Tooltip
                formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Revenue']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #e7e5e4' }}
              />
              <Area
                type="monotone"
                dataKey="revenueDollars"
                stroke="#2563eb"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#revGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">Top 5 selling products</h2>
            <PackageCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          {stats.topSellingProducts.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">No paid orders recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 px-3 text-right">Units</th>
                    <th className="py-2 pl-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {stats.topSellingProducts.map((item) => (
                    <tr key={item._id}>
                      <td className="py-2.5 pr-3 font-medium text-stone-900">{item.name}</td>
                      <td className="py-2.5 px-3 text-right text-stone-600">{item.unitsSold}</td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-stone-900">
                        {formatCurrency(item.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">Low-stock alerts (&lt; 5)</h2>
            <Link to="/admin/products" className="text-xs font-medium text-brand-600 hover:underline">
              Manage stock →
            </Link>
          </div>
          {stats.lowStockProducts.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">All products are well stocked.</p>
          ) : (
            <ul className="mt-4 divide-y divide-stone-100">
              {stats.lowStockProducts.map((product) => (
                <li key={product._id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900">{product.name}</p>
                    <p className="text-xs text-stone-500">SKU: {product.sku}</p>
                  </div>
                  <Badge variant={product.stock === 0 ? 'danger' : 'warning'}>
                    {product.stock} left
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
