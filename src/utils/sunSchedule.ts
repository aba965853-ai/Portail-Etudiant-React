import type { ThemeSchedule } from '../data/types';

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function normalizeHours(hours: number): number {
  return ((hours % 24) + 24) % 24;
}

/**
 * Computes approximate UTC minutes from midnight for sunrise or sunset
 * using the standard NOAA zenith solar algorithm (zenith = 90.833°).
 */
function computeSolarEventUtcMinutes(
  date: Date,
  latitude: number,
  longitude: number,
  isSunrise: boolean,
): number {
  const startOfYear = Date.UTC(date.getFullYear(), 0, 0);
  const currentUtcMidnight = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const dayOfYear = Math.floor((currentUtcMidnight - startOfYear) / 86400000);

  const lngHour = longitude / 15;
  const t = dayOfYear + ((isSunrise ? 6 : 18) - lngHour) / 24;

  const meanAnomaly = 0.9856 * t - 3.289;
  const trueLongitude = normalizeDegrees(
    meanAnomaly +
      1.916 * Math.sin(toRadians(meanAnomaly)) +
      0.02 * Math.sin(toRadians(2 * meanAnomaly)) +
      282.634,
  );

  let rightAscension = normalizeDegrees(
    toDegrees(Math.atan(0.91764 * Math.tan(toRadians(trueLongitude)))),
  );
  const lQuadrant = Math.floor(trueLongitude / 90) * 90;
  const raQuadrant = Math.floor(rightAscension / 90) * 90;
  rightAscension = (rightAscension + (lQuadrant - raQuadrant)) / 15;

  const sinDec = 0.39782 * Math.sin(toRadians(trueLongitude));
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosH =
    (Math.cos(toRadians(90.833)) - sinDec * Math.sin(toRadians(latitude))) /
    (cosDec * Math.cos(toRadians(latitude)));

  // Polar day / night fallback
  if (cosH > 1) return isSunrise ? 360 : 1080;
  if (cosH < -1) return isSunrise ? 300 : 1200;

  const hourAngle = isSunrise
    ? 360 - toDegrees(Math.acos(cosH))
    : toDegrees(Math.acos(cosH));
  const H = hourAngle / 15;

  const localMeanTime = H + rightAscension - 0.06571 * t - 6.622;
  const utcHours = normalizeHours(localMeanTime - lngHour);
  return Math.round(utcHours * 60);
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function parseHHMMToMinutes(value: string, fallback: number): number {
  const parts = value.split(':');
  const h = Number.parseInt(parts[0] ?? '', 10);
  const m = Number.parseInt(parts[1] ?? '', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export interface SunTimes {
  sunriseMinutes: number;
  sunsetMinutes: number;
  sunriseLabel: string;
  sunsetLabel: string;
}

export function computeLocalSunTimes(
  date: Date,
  latitude: number,
  longitude: number,
): SunTimes {
  // getTimezoneOffset returns (UTC - Local) in minutes
  const tzOffsetMinutes = -date.getTimezoneOffset();
  const sunriseUtc = computeSolarEventUtcMinutes(date, latitude, longitude, true);
  const sunsetUtc = computeSolarEventUtcMinutes(date, latitude, longitude, false);

  const sunriseMinutes = ((sunriseUtc + tzOffsetMinutes) % 1440 + 1440) % 1440;
  const sunsetMinutes = ((sunsetUtc + tzOffsetMinutes) % 1440 + 1440) % 1440;

  return {
    sunriseMinutes,
    sunsetMinutes,
    sunriseLabel: formatMinutesToHHMM(sunriseMinutes),
    sunsetLabel: formatMinutesToHHMM(sunsetMinutes),
  };
}

export interface EvaluatedThemeSchedule {
  isDark: boolean;
  lightStartMinutes: number;
  darkStartMinutes: number;
  lightStartLabel: string;
  darkStartLabel: string;
  currentMinutes: number;
  nextSwitchLabel: string;
  nextSwitchMode: 'light' | 'dark';
  daylightProgress: number; // 0..100 position along 24h cycle
}

export function evaluateThemeSchedule(
  schedule: ThemeSchedule,
  now: Date = new Date(),
): EvaluatedThemeSchedule {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  let lightStartMinutes: number;
  let darkStartMinutes: number;

  if (schedule.source === 'sunset') {
    const sun = computeLocalSunTimes(now, schedule.latitude, schedule.longitude);
    lightStartMinutes = sun.sunriseMinutes;
    darkStartMinutes = sun.sunsetMinutes;
  } else {
    lightStartMinutes = parseHHMMToMinutes(schedule.customLightTime, 7 * 60);
    darkStartMinutes = parseHHMMToMinutes(schedule.customDarkTime, 19 * 60);
  }

  let isDark: boolean;
  if (lightStartMinutes === darkStartMinutes) {
    isDark = false;
  } else if (lightStartMinutes < darkStartMinutes) {
    // Standard day schedule: light between sunrise and sunset
    isDark = currentMinutes < lightStartMinutes || currentMinutes >= darkStartMinutes;
  } else {
    // Inverted schedule: dark starts in morning, light starts in evening
    isDark = currentMinutes >= darkStartMinutes && currentMinutes < lightStartMinutes;
  }

  const nextSwitchMode: 'light' | 'dark' = isDark ? 'light' : 'dark';
  const nextSwitchLabel = formatMinutesToHHMM(
    isDark ? lightStartMinutes : darkStartMinutes,
  );

  return {
    isDark,
    lightStartMinutes,
    darkStartMinutes,
    lightStartLabel: formatMinutesToHHMM(lightStartMinutes),
    darkStartLabel: formatMinutesToHHMM(darkStartMinutes),
    currentMinutes,
    nextSwitchLabel,
    nextSwitchMode,
    daylightProgress: (currentMinutes / 1440) * 100,
  };
}
