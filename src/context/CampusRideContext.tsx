import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_VERIFIED_STUDENT,
  INITIAL_HOST_REQUESTS,
  INITIAL_PAST_RIDES,
  INITIAL_TRANSACTIONS,
  INITIAL_VEHICLES,
} from '../data/campusData';
import type {
  ActiveRide,
  AppMode,
  AppTab,
  BookingDurationKey,
  CampusZone,
  HostRequest,
  PastRide,
  RideChecklist,
  StudentProfile,
  ToastMessage,
  Vehicle,
  VehicleCategory,
  WalletTransaction,
} from '../types';
import {
  calculateCo2SavedGrams,
  calculateFareBreakdown,
  DURATION_OPTIONS,
  generateHandoverOtp,
} from '../utils/fare';

const STORAGE_KEY = 'campusride_state_v1';

interface PersistedState {
  darkMode: boolean;
  student: StudentProfile | null;
  mode: AppMode;
  activeZone: CampusZone;
  vehicles: Vehicle[];
  favorites: string[];
  walletBalance: number;
  transactions: WalletTransaction[];
  activeRide: ActiveRide | null;
  pastRides: PastRide[];
  hostRequests: HostRequest[];
  todayEarnings: number;
  weeklyEarnings: number;
}

const getDefaultState = (): PersistedState => ({
  darkMode: false,
  student: null,
  mode: 'rider',
  activeZone: 'All Zones',
  vehicles: INITIAL_VEHICLES,
  favorites: ['veh-activa-6g', 'veh-yulu-miracle'],
  walletBalance: 413,
  transactions: INITIAL_TRANSACTIONS,
  activeRide: null,
  pastRides: INITIAL_PAST_RIDES,
  hostRequests: INITIAL_HOST_REQUESTS,
  todayEarnings: 145,
  weeklyEarnings: 860,
});

function loadInitialState(): PersistedState {
  const fallback = getDefaultState();
  const params = new URLSearchParams(window.location.search);
  const autoStart = params.get('autostart') === '1';

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return autoStart ? { ...fallback, student: DEFAULT_VERIFIED_STUDENT } : fallback;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const merged: PersistedState = {
      ...fallback,
      ...parsed,
      vehicles:
        Array.isArray(parsed.vehicles) && parsed.vehicles.length > 0
          ? parsed.vehicles
          : INITIAL_VEHICLES,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : INITIAL_TRANSACTIONS,
      pastRides: Array.isArray(parsed.pastRides) ? parsed.pastRides : INITIAL_PAST_RIDES,
      hostRequests: Array.isArray(parsed.hostRequests) ? parsed.hostRequests : INITIAL_HOST_REQUESTS,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : fallback.favorites,
    };
    if (autoStart && !merged.student) {
      merged.student = DEFAULT_VERIFIED_STUDENT;
    }
    return merged;
  } catch {
    return autoStart ? { ...fallback, student: DEFAULT_VERIFIED_STUDENT } : fallback;
  }
}

interface CampusRideContextValue extends PersistedState {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  bookingVehicle: Vehicle | null;
  openBooking: (vehicle: Vehicle) => void;
  closeBooking: () => void;
  sosOpen: boolean;
  setSosOpen: (open: boolean) => void;
  toggleDarkMode: () => void;
  setMode: (mode: AppMode) => void;
  setActiveZone: (zone: CampusZone) => void;
  completeOnboarding: (profile: StudentProfile) => void;
  signOutStudent: () => void;
  toggleFavorite: (vehicleId: string) => void;
  addWalletMoney: (amount: number) => void;
  withdrawEarnings: (upiId: string) => boolean;
  bookVehicle: (
    vehicle: Vehicle,
    durationKey: BookingDurationKey,
    promoCode: string,
    paymentMethod: 'wallet' | 'upi'
  ) => boolean;
  updateChecklist: (partial: Partial<RideChecklist>) => void;
  startActiveRide: () => void;
  endActiveRide: () => void;
  submitRideReview: (rating: number, compliments: string[]) => void;
  addHostListing: (input: {
    category: VehicleCategory;
    model: string;
    hourlyRate: number;
    dailyRate: number;
    zone: Exclude<CampusZone, 'All Zones'>;
    pickupSpot: string;
    helmetIncluded: boolean;
    slots: string[];
  }) => void;
  toggleVehicleAvailability: (vehicleId: string) => void;
  respondHostRequest: (requestId: string, action: 'accepted' | 'declined' | 'handed_over', otpInput?: string) => boolean;
  pendingRequestCount: number;
  toasts: ToastMessage[];
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => void;
}

const CampusRideContext = createContext<CampusRideContextValue | null>(null);

export const CampusRideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [bookingVehicle, setBookingVehicle] = useState<Vehicle | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted sandboxes
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const nowTimeLabel = () => {
    const d = new Date();
    return `Today, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`;
  };

  const toggleDarkMode = () => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const setMode = (mode: AppMode) => {
    setState((prev) => ({ ...prev, mode }));
    if (mode === 'host') {
      setActiveTab('host');
      pushToast('Switched to Host Mode — manage requests & earnings', 'info');
    } else {
      setActiveTab('home');
      pushToast('Switched to Rider Mode — find a ride nearby', 'info');
    }
  };

  const setActiveZone = (activeZone: CampusZone) => {
    setState((prev) => ({ ...prev, activeZone }));
  };

  const completeOnboarding = (profile: StudentProfile) => {
    setState((prev) => ({ ...prev, student: profile }));
    setActiveTab('home');
    pushToast(`Welcome, ${profile.name}! Verified student badge unlocked.`, 'success');
  };

  const signOutStudent = () => {
    setState((prev) => ({ ...prev, student: null }));
    setActiveTab('home');
  };

  const toggleFavorite = (vehicleId: string) => {
    setState((prev) => {
      const exists = prev.favorites.includes(vehicleId);
      const favorites = exists
        ? prev.favorites.filter((id) => id !== vehicleId)
        : [...prev.favorites, vehicleId];
      pushToast(exists ? 'Removed from saved rides' : 'Saved to favourite rides', 'info');
      return { ...prev, favorites };
    });
  };

  const addWalletMoney = (amount: number) => {
    const clean = Math.max(0, Math.round(amount));
    if (clean < 10) return;
    setState((prev) => ({
      ...prev,
      walletBalance: prev.walletBalance + clean,
      transactions: [
        {
          id: `txn-${Date.now()}`,
          title: 'Campus Wallet Top-up',
          subtitle: 'Instant UPI transfer',
          amount: clean,
          timestamp: nowTimeLabel(),
          type: 'topup',
        },
        ...prev.transactions,
      ],
    }));
    pushToast(`₹${clean} added to your Campus Wallet`, 'success');
  };

  const withdrawEarnings = (upiId: string) => {
    const trimmed = upiId.trim();
    if (!trimmed.includes('@') || trimmed.length < 5) {
      pushToast('Enter a valid UPI ID like name@okaxis', 'warning');
      return false;
    }
    if (state.todayEarnings <= 0) {
      pushToast('No pending earnings available to withdraw', 'info');
      return false;
    }
    const payout = state.todayEarnings;
    setState((prev) => ({
      ...prev,
      todayEarnings: 0,
      transactions: [
        {
          id: `txn-${Date.now()}`,
          title: `Withdrawn to ${trimmed}`,
          subtitle: 'Host earnings UPI payout',
          amount: payout,
          timestamp: nowTimeLabel(),
          type: 'withdrawal',
        },
        ...prev.transactions,
      ],
    }));
    pushToast(`₹${payout} sent instantly to ${trimmed}`, 'success');
    return true;
  };

  const bookVehicle = (
    vehicle: Vehicle,
    durationKey: BookingDurationKey,
    promoCode: string,
    paymentMethod: 'wallet' | 'upi'
  ) => {
    const breakdown = calculateFareBreakdown(
      vehicle.hourlyRate,
      vehicle.dailyRate,
      vehicle.category,
      durationKey,
      promoCode
    );
    if (paymentMethod === 'wallet' && state.walletBalance < breakdown.total) {
      pushToast(`Insufficient wallet balance (need ₹${breakdown.total}). Switch to UPI or top up.`, 'warning');
      return false;
    }

    const durationMeta = DURATION_OPTIONS.find((d) => d.key === durationKey) ?? DURATION_OPTIONS[1];
    const otp = generateHandoverOtp(`${vehicle.id}-${Date.now()}`);
    const newRide: ActiveRide = {
      id: `ride-${Date.now()}`,
      vehicleId: vehicle.id,
      durationKey,
      durationLabel: durationMeta.label,
      otp,
      qrCodeToken: `CR-${vehicle.plateSuffix.replace(/\s+/g, '')}-${otp}`,
      status: 'awaiting_handover',
      paymentMethod,
      promoCode: breakdown.promoApplied?.code,
      baseFare: breakdown.baseFare,
      discount: breakdown.discount,
      platformFee: breakdown.platformFee,
      deposit: breakdown.deposit,
      totalPaid: breakdown.total,
      bookedAt: Date.now(),
      checklist: {
        brakes: false,
        tyres: false,
        helmet: !vehicle.helmetIncluded,
      },
      hostName: vehicle.host.name,
      hostPhone: vehicle.host.phone,
      vehicleModel: vehicle.model,
      pickupSpot: vehicle.pickupSpot,
      zone: vehicle.zone,
      category: vehicle.category,
      hourlyRate: vehicle.hourlyRate,
    };

    setState((prev) => ({
      ...prev,
      walletBalance: paymentMethod === 'wallet' ? prev.walletBalance - breakdown.total : prev.walletBalance,
      activeRide: newRide,
      transactions: [
        {
          id: `txn-${Date.now()}`,
          title: vehicle.model,
          subtitle: `${durationMeta.label} · ${paymentMethod === 'wallet' ? 'Campus Wallet' : 'UPI'}`,
          amount: -breakdown.total,
          timestamp: nowTimeLabel(),
          type: 'ride',
        },
        ...prev.transactions,
      ],
    }));

    setBookingVehicle(null);
    setActiveTab('rides');
    pushToast(`Booked ${vehicle.model}! Handover OTP: ${otp}`, 'success');
    return true;
  };

  const updateChecklist = (partial: Partial<RideChecklist>) => {
    setState((prev) => {
      if (!prev.activeRide) return prev;
      return {
        ...prev,
        activeRide: {
          ...prev.activeRide,
          checklist: {
            ...prev.activeRide.checklist,
            ...partial,
          },
        },
      };
    });
  };

  const startActiveRide = () => {
    setState((prev) => {
      if (!prev.activeRide) return prev;
      return {
        ...prev,
        activeRide: {
          ...prev.activeRide,
          status: 'in_progress',
          startedAt: Date.now(),
        },
      };
    });
    pushToast('Ride unlocked! Safe riding on campus.', 'success');
  };

  const endActiveRide = () => {
    setState((prev) => {
      if (!prev.activeRide) return prev;
      return {
        ...prev,
        activeRide: {
          ...prev.activeRide,
          status: 'completed_pending_review',
          endedAt: Date.now(),
        },
      };
    });
    pushToast('Ride ended. Rate your host to complete.', 'info');
  };

  const submitRideReview = (rating: number, compliments: string[]) => {
    setState((prev) => {
      if (!prev.activeRide) return prev;
      const elapsedMins = prev.activeRide.startedAt
        ? Math.max(15, Math.round(((prev.activeRide.endedAt ?? Date.now()) - prev.activeRide.startedAt) / 60000))
        : 30;
      const co2SavedGrams = calculateCo2SavedGrams(prev.activeRide.category, elapsedMins);
      const completed: PastRide = {
        id: prev.activeRide.id,
        vehicleId: prev.activeRide.vehicleId,
        vehicleModel: prev.activeRide.vehicleModel,
        hostName: prev.activeRide.hostName,
        category: prev.activeRide.category,
        zone: prev.activeRide.zone,
        dateLabel: nowTimeLabel(),
        durationLabel: prev.activeRide.durationLabel,
        totalPaid: prev.activeRide.totalPaid,
        co2SavedGrams,
        rating,
        compliments,
      };
      return {
        ...prev,
        activeRide: null,
        pastRides: [completed, ...prev.pastRides],
      };
    });
    pushToast('Thanks for rating! Green ride logged.', 'success');
    setActiveTab('rides');
  };

  const addHostListing: CampusRideContextValue['addHostListing'] = (input) => {
    const student = state.student ?? DEFAULT_VERIFIED_STUDENT;
    const initials = student.name
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const zoneOffsets: Record<Exclude<CampusZone, 'All Zones'>, { x: number; y: number }> = {
      'Main Gate': { x: 22 + Math.floor(Math.random() * 8), y: 74 + Math.floor(Math.random() * 8) },
      'Hostel Block A': { x: 22 + Math.floor(Math.random() * 8), y: 20 + Math.floor(Math.random() * 8) },
      'Central Library': { x: 48 + Math.floor(Math.random() * 8), y: 36 + Math.floor(Math.random() * 8) },
      'Tech Park': { x: 74 + Math.floor(Math.random() * 8), y: 24 + Math.floor(Math.random() * 8) },
      'Food Court': { x: 66 + Math.floor(Math.random() * 8), y: 68 + Math.floor(Math.random() * 8) },
    };

    const artworkByCategory: Record<VehicleCategory, Vehicle['artworkVariant']> = {
      cycle: 'rockrider',
      ecycle: 'ather',
      scooter: 'ather',
      bike: 'pulsar',
    };

    const newVehicle: Vehicle = {
      id: `veh-user-${Date.now()}`,
      model: input.model.trim(),
      category: input.category,
      zone: input.zone,
      pickupSpot: input.pickupSpot.trim(),
      distanceMeters: 120,
      walkMinutes: 2,
      hourlyRate: Math.round(input.hourlyRate),
      dailyRate: Math.round(input.dailyRate),
      energyLevel: input.category === 'cycle' ? 100 : 88,
      energyLabel: input.category === 'cycle' ? 'Manual' : input.category === 'ecycle' ? 'Battery' : 'Fuel',
      helmetIncluded: input.helmetIncluded,
      rating: 5.0,
      reviewCount: 1,
      host: {
        name: student.name,
        department: student.branch,
        year: student.year,
        rating: 5.0,
        ridesHosted: 1,
        phone: '+91 98450 00123',
        initials,
      },
      artworkVariant: artworkByCategory[input.category],
      colorTag: 'Student Listed',
      plateSuffix: `CAMP-${Math.floor(100 + Math.random() * 899)}`,
      mapX: zoneOffsets[input.zone].x,
      mapY: zoneOffsets[input.zone].y,
      availableSlots: input.slots,
      available: true,
      isUserListing: true,
    };

    setState((prev) => ({
      ...prev,
      vehicles: [newVehicle, ...prev.vehicles],
    }));
    pushToast(`${newVehicle.model} is now live on CampusRide!`, 'success');
  };

  const toggleVehicleAvailability = (vehicleId: string) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === vehicleId ? { ...v, available: !v.available } : v
      ),
    }));
  };

  const respondHostRequest = (
    requestId: string,
    action: 'accepted' | 'declined' | 'handed_over',
    otpInput?: string
  ) => {
    const req = state.hostRequests.find((r) => r.id === requestId);
    if (!req) return false;
    if (action === 'handed_over') {
      if ((otpInput ?? '').trim() !== req.otp) {
        pushToast('Incorrect handover OTP. Check the rider’s screen.', 'danger');
        return false;
      }
      setState((prev) => ({
        ...prev,
        hostRequests: prev.hostRequests.map((r) =>
          r.id === requestId ? { ...r, status: 'handed_over' } : r
        ),
        todayEarnings: prev.todayEarnings + req.payout,
        weeklyEarnings: prev.weeklyEarnings + req.payout,
        walletBalance: prev.walletBalance + req.payout,
        transactions: [
          {
            id: `txn-${Date.now()}`,
            title: `Host Payout · ${req.vehicleModel}`,
            subtitle: `Handed over to ${req.riderName}`,
            amount: req.payout,
            timestamp: nowTimeLabel(),
            type: 'earning',
          },
          ...prev.transactions,
        ],
      }));
      pushToast(`Handover verified! ₹${req.payout} credited to your earnings.`, 'success');
      return true;
    }

    setState((prev) => ({
      ...prev,
      hostRequests: prev.hostRequests.map((r) =>
        r.id === requestId ? { ...r, status: action } : r
      ),
    }));
    pushToast(
      action === 'accepted'
        ? `Accepted ${req.riderName}'s booking. Ask for OTP ${req.otp} at pickup.`
        : `Declined ${req.riderName}'s request.`,
      action === 'accepted' ? 'success' : 'info'
    );
    return true;
  };

  const resetDemo = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState({ ...getDefaultState(), student: DEFAULT_VERIFIED_STUDENT });
    setActiveTab('home');
    pushToast('Demo data refreshed', 'info');
  };

  const pendingRequestCount = useMemo(
    () => state.hostRequests.filter((r) => r.status === 'pending').length,
    [state.hostRequests]
  );

  const value: CampusRideContextValue = {
    ...state,
    activeTab,
    setActiveTab,
    bookingVehicle,
    openBooking: (v) => setBookingVehicle(v),
    closeBooking: () => setBookingVehicle(null),
    sosOpen,
    setSosOpen,
    toggleDarkMode,
    setMode,
    setActiveZone,
    completeOnboarding,
    signOutStudent,
    toggleFavorite,
    addWalletMoney,
    withdrawEarnings,
    bookVehicle,
    updateChecklist,
    startActiveRide,
    endActiveRide,
    submitRideReview,
    addHostListing,
    toggleVehicleAvailability,
    respondHostRequest,
    pendingRequestCount,
    toasts,
    pushToast,
    dismissToast,
    resetDemo,
  };

  return <CampusRideContext.Provider value={value}>{children}</CampusRideContext.Provider>;
};

export function useCampusRide(): CampusRideContextValue {
  const ctx = useContext(CampusRideContext);
  if (!ctx) {
    throw new Error('useCampusRide must be used inside CampusRideProvider');
  }
  return ctx;
}
