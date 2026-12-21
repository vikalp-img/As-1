import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge';
import { formatCurrency, formatDateTime, getErrorMessage } from '@/lib/formatters';
import { adminApi } from '../api/adminApi';

const NEXT_ACTIONS = {
  paid: [{ label: 'Mark shipped', status: 'shipped' }],
  shipped: [{ label: 'Mark delivered', status: 'delivered' }]
};

export default function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');

  const queryKey = ['admin', 'orders', { page, status, from, to, search }];
  const ordersQuery = useQuery({
    queryKey,
    queryFn: () => adminApi.listOrders({ page, limit: 15, status, from, to, search })
  });

  const statusMutation = useMutation({
    mutationFn: adminApi.updateOrderStatus,
    onSuccess: (_order, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast.success(`Order moved to ${vars.status}`);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, 'Failed to update order status'));
    }
  });

  const orders = ordersQuery.data?.items || [];
  const meta = ordersQuery.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex-1 min-w-[180px]">
          <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor="order-search">
            Order number
          </label>
          <input
            id="order-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="GK-2026..."
            className="h-9 w-full rounded-lg border border-stone-300 px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor="order-status">
            Status
          </label>
          <select
            id="order-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-stone-300 bg-white px-3 text-sm"
          >
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor="order-from">
            From
          </label>
          <input
            id="order-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-stone-300 px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor="order-to">
            To
          </label>
          <input
            id="order-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-stone-300 px-3 text-sm"
          />
        </div>
      </div>

      {ordersQuery.isLoading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : ordersQuery.isError ? (
        <ErrorState
          message={getErrorMessage(ordersQuery.error, 'Could not load orders')}
          onRetry={() => ordersQuery.refetch()}
        />
      ) : orders.length === 0 ? (
        <EmptyState title="No matching orders" description="Try adjusting the status or date range." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((order) => {
                  const actions = NEXT_ACTIONS[order.status] || [];
                  const canCancel = ['pending', 'paid'].includes(order.status);

                  return (
                    <tr key={order._id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-stone-900">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-stone-900">{order.user?.name || 'Customer'}</p>
                        <p className="text-xs text-stone-500">{order.user?.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-stone-900">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          {actions.map((action) => (
                            <Button
                              key={action.status}
                              size="sm"
                              isLoading={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({ id: order._id, status: action.status })
                              }
                            >
                              {action.label}
                            </Button>
                          ))}
                          {canCancel && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={statusMutation.isPending}
                              onClick={() => {
                                if (window.confirm('Cancel order and restore stock?')) {
                                  statusMutation.mutate({ id: order._id, status: 'cancelled' });
                                }
                              }}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3">
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasPrevPage}
                onClick={() => {
                  setPage((p) => p - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Previous
              </Button>
              <span className="text-xs text-stone-600">
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => {
                  setPage((p) => p + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
