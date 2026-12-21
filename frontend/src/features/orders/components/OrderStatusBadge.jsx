import { Badge } from '@/components/ui';

const STATUS_VARIANTS = {
  pending: 'warning',
  paid: 'info',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'danger'
};

export function OrderStatusBadge({ status }) {
  return <Badge variant={STATUS_VARIANTS[status] || 'neutral'}>{status}</Badge>;
}
