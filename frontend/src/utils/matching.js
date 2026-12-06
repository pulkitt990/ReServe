const EARTH_RADIUS_KM = 6371.0;
const BUFFER_MINUTES = 20.0;
const SPEED_KMH = 25.0;
const MAX_RADIUS_KM = 15.0;
const MAX_URGENCY_WINDOW_MIN = 720.0;

export function haversineKm(lat1, lon1, lat2, lon2) {
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dPhi = ((lat2 - lat1) * Math.PI) / 180;
  const dLam = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLam / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function evaluateMatchForNGO(listing, ngo) {
  const distKm = haversineKm(listing.latitude, listing.longitude, ngo.latitude, ngo.longitude);
  const travelMin = (distKm / SPEED_KMH) * 60.0;
  const marginMin = listing.minutes_to_expiry - (travelMin + BUFFER_MINUTES);
  const capMeals = Math.max(0, ngo.current_capacity_meals);
  const totalCap = Math.max(1, ngo.total_capacity_meals || capMeals || 100);
  const acceptedTypes = Array.isArray(ngo.accepted_types) ? ngo.accepted_types : null;
  const acceptsFoodType =
    !acceptedTypes || !listing.food_type || acceptedTypes.includes(listing.food_type);

  let isFeasible = true;
  let rejectionReason = null;

  if (!ngo.verified) {
    isFeasible = false;
    rejectionReason = 'NGO is awaiting admin verification';
  } else if (!acceptsFoodType) {
    isFeasible = false;
    rejectionReason = `Does not accept ${String(listing.food_type).replace('_', ' ')}`;
  } else if (capMeals < listing.quantity_meals) {
    isFeasible = false;
    rejectionReason = `Capacity short (${capMeals}/${listing.quantity_meals} meals)`;
  } else if (distKm > MAX_RADIUS_KM) {
    isFeasible = false;
    rejectionReason = `Outside ${MAX_RADIUS_KM} km rescue radius (${distKm.toFixed(1)} km)`;
  } else if (marginMin < 0) {
    isFeasible = false;
    rejectionReason = `Transit (${Math.round(travelMin)}m) + 20m buffer exceeds expiry`;
  }

  const urgencyScore = Math.max(
    0,
    Math.min(1, 1.0 - listing.minutes_to_expiry / MAX_URGENCY_WINDOW_MIN)
  );
  const proximityScore = Math.max(0, Math.min(1, 1.0 - distKm / MAX_RADIUS_KM));
  const capacityScore = Math.max(0, Math.min(1, capMeals / totalCap));
  const totalScore = isFeasible
    ? 0.45 * urgencyScore + 0.3 * proximityScore + 0.25 * capacityScore
    : 0;

  return {
    isFeasible,
    rejectionReason,
    distanceKm: Number(distKm.toFixed(1)),
    travelMin: Math.max(3, Math.round(travelMin)),
    marginMin: Math.round(marginMin),
    acceptsFoodType,
    urgencyScore: Math.round(urgencyScore * 100),
    proximityScore: Math.round(proximityScore * 100),
    capacityScore: Math.round(capacityScore * 100),
    totalScore: Number(totalScore.toFixed(3)),
    matchPercent: isFeasible ? Math.min(99, Math.max(45, Math.round(totalScore * 100))) : 0,
    explainableSummary: isFeasible
      ? `Matched because it is ${distKm.toFixed(1)} km away (~${Math.max(3, Math.round(travelMin))}m drive), ${capMeals} meal slots are available, accepts ${(listing.food_type || 'cooked').replace('_', ' ')}, and fits a +${Math.round(marginMin)}m pickup window before expiry.`
      : rejectionReason,
  };
}

export function formatCountdownParts(minutes) {
  if (minutes <= 0) {
    return { text: 'EXPIRED', urgent: true, clock: '00:00:00' };
  }
  const totalSeconds = Math.max(0, Math.floor(minutes * 60));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return {
    text: hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m left`,
    urgent: minutes < 90,
    clock: `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
  };
}
