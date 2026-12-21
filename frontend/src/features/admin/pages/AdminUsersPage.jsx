import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Badge, Button, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { selectCurrentUser } from '@/features/auth/authSlice';
import { formatDate, getErrorMessage } from '@/lib/formatters';
import { adminApi } from '../api/adminApi';

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';
  const currentUser = useSelector(selectCurrentUser);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(urlSearch);

  useEffect(() => {
    setSearch(urlSearch);
    setPage(1);
  }, [urlSearch]);

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', { page, search }],
    queryFn: () => adminApi.listUsers({ page, limit: 20, search })
  });

  const statusMutation = useMutation({
    mutationFn: adminApi.updateUserStatus,
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      toast.success(`${user.name} ${user.isActive ? 'reactivated' : 'deactivated'}`);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to update user'))
  });

  const users = usersQuery.data?.items || [];
  const meta = usersQuery.data?.meta;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-stone-200 bg-white p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search users by name or email..."
          aria-label="Search users"
          className="h-9 w-full max-w-sm rounded-lg border border-stone-300 px-3 text-sm"
        />
      </div>

      {usersQuery.isLoading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : usersQuery.isError ? (
        <ErrorState
          message={getErrorMessage(usersQuery.error, 'Could not load users')}
          onRetry={() => usersQuery.refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try another search query." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.map((user) => {
                  const isSelf = currentUser && String(currentUser._id) === String(user._id);

                  return (
                    <tr key={user._id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-stone-900">{user.name}</p>
                        <p className="text-xs text-stone-500">{user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={user.role === 'admin' ? 'info' : 'neutral'}>
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={user.isActive ? 'success' : 'danger'}>
                          {user.isActive ? 'Active' : 'Deactivated'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!isSelf && (
                          <Button
                            size="sm"
                            variant={user.isActive ? 'outline' : 'secondary'}
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({ id: user._id, isActive: !user.isActive })
                            }
                          >
                            {user.isActive ? 'Deactivate' : 'Reactivate'}
                          </Button>
                        )}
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
                Page {meta.page} of {meta.totalPages}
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
