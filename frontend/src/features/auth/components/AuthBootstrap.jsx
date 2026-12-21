import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { authApi } from '../api/authApi';
import { clearCredentials, setCredentials } from '../authSlice';

export function AuthBootstrap({ children }) {
  const dispatch = useDispatch();
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    let active = true;
    authApi
      .refresh()
      .then((session) => {
        if (!active) return;
        dispatch(setCredentials({ accessToken: session.accessToken, user: session.user }));
      })
      .catch(() => {
        if (!active) return;
        dispatch(clearCredentials());
      });

    return () => {
      active = false;
    };
  }, [dispatch]);

  return children;
}
