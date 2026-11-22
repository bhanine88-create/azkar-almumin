import { Coordinates, CalculationMethod, PrayerTimes as AdhanTimes, Madhab } from 'adhan';

/**
 * Maps method value to adhan CalculationMethod.
 * Values are Aladhan method ids, the same ones the in-app timings request uses.
 */
function getCalculationMethod(methodValue: string) {
  switch (methodValue) {
    case '1': return CalculationMethod.Karachi();
    case '2': return CalculationMethod.NorthAmerica();
    case '3': return CalculationMethod.MuslimWorldLeague();
    case '4': return CalculationMethod.UmmAlQura();
    case '5': return CalculationMethod.Egyptian();
    case '8': return CalculationMethod.Dubai();
    case '9': return CalculationMethod.Kuwait();
    case '10': return CalculationMethod.Qatar();
    case '11': return CalculationMethod.Singapore();
    case '12': {
      // UOIF (France) has no adhan preset: Fajr and Isha at 12°.
      const params = CalculationMethod.Other();
      params.fajrAngle = 12;
      params.ishaAngle = 12;
      return params;
    }
    case '13': return CalculationMethod.Turkey();
    default: return CalculationMethod.MuslimWorldLeague();
  }
}

/**
 * Calculates exact prayer date-times for a specific day using offline Adhan library
 */
export function calculatePrayerTimesForDate(
  date: Date,
  lat: number,
  lng: number,
  method: string,
  asrMethod: string,
  offsets: Record<string, number> = {},
  daylightSaving: boolean = false
): Record<string, Date> {
  const coordinates = new Coordinates(lat, lng);
  const params = getCalculationMethod(method);
  params.madhab = asrMethod === '1' ? Madhab.Hanafi : Madhab.Shafi;

  const adhan = new AdhanTimes(coordinates, date, params);

  const rawTimes: Record<string, Date> = {
    Fajr: adhan.fajr,
    Sunrise: adhan.sunrise,
    Dhuhr: adhan.dhuhr,
    Asr: adhan.asr,
    Maghrib: adhan.maghrib,
    Isha: adhan.isha,
  };

  const results: Record<string, Date> = {};

  Object.entries(rawTimes).forEach(([key, d]) => {
    if (!d || isNaN(d.getTime())) return;
    const adjusted = new Date(d.getTime());
    if (offsets[key]) {
      adjusted.setMinutes(adjusted.getMinutes() + offsets[key]);
    }
    if (daylightSaving) {
      adjusted.setHours(adjusted.getHours() + 1);
    }
    results[key] = adjusted;
  });

  return results;
}

