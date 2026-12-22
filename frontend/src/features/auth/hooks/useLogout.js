import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import { clearCredentials, finishLogout, startLogout } from '../authSlice';

export function useLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const openLogoutConfirm = () => setIsConfirmOpen(true);
  const closeLogoutConfirm = () => {
    if (!isLoggingOut) setIsConfirmOpen(false);
  };

  const confirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if server call fails
    } finally {
      setIsLoggingOut(false);
      setIsConfirmOpen(false);
    }

    dispatch(startLogout());
    dispatch(clearCredentials());
    queryClient.clear();
    navigate('/', { replace: true });
    toast.success('Signed out');
    setTimeout(() => dispatch(finishLogout()), 200);
  };

  return {
    isConfirmOpen,
    isLoggingOut,
    openLogoutConfirm,
    closeLogoutConfirm,
    confirmLogout
  };
}
