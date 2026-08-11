import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import { homeRepository } from '../../../services/firebase/repositories';
import { userRepository } from '../../../services/firebase/repositories';
import { shouldUseMockData, isFirebaseConfigured } from '../../../services/firebase';
import { useAuth } from '../../auth/context/AuthContext';

export const HomeContext = createContext({
  home: null,
  homeId: null,
  loading: true,
  needsInitialization: false,
  error: null,
});

export function HomeProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [home, setHome] = useState(null);
  const [homeId, setHomeId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsInitialization, setNeedsInitialization] = useState(false);
  const [error, setError] = useState(null);

  const homeUnsubRef = useRef(null);
  const userUnsubRef = useRef(null);

  useEffect(() => {
    if (authLoading) return;

    if (shouldUseMockData()) {
      setHome(MOCK_HOME);
      setHomeId(MOCK_HOME_ID);
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured()) {
      setError('Firebase is not configured.');
      setLoading(false);
      return;
    }

    if (!user) {
      setHome(null);
      setHomeId(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setNeedsInitialization(false);
    setError(null);

    // Clean up previous subscriptions
    if (homeUnsubRef.current) { homeUnsubRef.current(); homeUnsubRef.current = null; }
    if (userUnsubRef.current) { userUnsubRef.current(); userUnsubRef.current = null; }

    // Subscribe to user document in REAL-TIME to detect currentHomeId changes
    userUnsubRef.current = userRepository.subscribeToUser(user.uid, (userDoc) => {
      const resolvedHomeId = userDoc?.currentHomeId || null;

      if (!resolvedHomeId) {
        setNeedsInitialization(true);
        setHomeId(null);
        setHome(null);
        setLoading(false);
        return;
      }

      setNeedsInitialization(false);

      // If homeId changed, re-subscribe to the new home
      if (resolvedHomeId !== homeUnsubRef.current?._homeId) {
        // Clean up old home subscription
        if (homeUnsubRef.current) { homeUnsubRef.current(); homeUnsubRef.current = null; }

        setHomeId(resolvedHomeId);

        // Subscribe to real-time home updates
        const unsubHome = homeRepository.subscribeToHome(resolvedHomeId, (homeData) => {
          if (homeData) {
            setHome(homeData);
            setError(null);
          } else {
            setError('Home document not found in Firestore.');
          }
          setLoading(false);
        });

        // Tag the unsubscribe function with the homeId for comparison
        unsubHome._homeId = resolvedHomeId;
        homeUnsubRef.current = unsubHome;
      }
    });

    return () => {
      if (homeUnsubRef.current) { homeUnsubRef.current(); homeUnsubRef.current = null; }
      if (userUnsubRef.current) { userUnsubRef.current(); userUnsubRef.current = null; }
    };
  }, [user, authLoading]);

  return (
    <HomeContext.Provider value={{ home, homeId, loading, needsInitialization, error }}>
      {children}
    </HomeContext.Provider>
  );
}

export const useHomeContext = () => useContext(HomeContext);
