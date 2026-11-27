import {
  AirQualityInput,
  AirQualityPlan,
  ExposureRiskLevel,
  IndoorHack,
  SustainableSwap,
} from '../types/airQuality.ts';
import { classifyAqi } from './aqiHelpers.ts';

/** Standard subtle banner displayed when live Gemini API is temporarily unavailable. */
export const OFFLINE_FALLBACK_NOTICE =
  'Live AI busy — showing evidence-based offline guidance';

/**
 * Generates a deterministic, AQI-band-matched offline action plan so users
 * always receive clinically grounded winter smog guidance if Gemini experiences
 * transient rate limits or timeouts.
 *
 * @param input - Sanitized household air quality profile.
 * @returns Structured AirQualityPlan matching the Gemini JSON schema.
 */
export function buildOfflineFallbackPlan(input: AirQualityInput): AirQualityPlan {
  const band = classifyAqi(input.aqi);
  const hasPurifier = input.homeSetup.includes('Air Purifier Available');
  const usesLpg = input.homeSetup.includes('LPG / Gas');
  const isHighRiskGroup = input.sensitivities.some((profile) =>
    [
      'Infants / Young Children',
      'Elderly (65+)',
      'Asthma / Respiratory Condition',
      'Outdoor Worker',
    ].includes(profile)
  );

  const isSevereOrVeryPoor = input.aqi > 300;
  const isPoor = input.aqi > 200 && input.aqi <= 300;
  const isModerate = input.aqi > 100 && input.aqi <= 200;

  const morningRiskLevel: ExposureRiskLevel = isSevereOrVeryPoor
    ? 'Critical'
    : isPoor || isHighRiskGroup
      ? 'High'
      : isModerate
        ? 'Moderate'
        : 'Low';

  const afternoonRiskLevel: ExposureRiskLevel = isSevereOrVeryPoor
    ? 'High'
    : isPoor
      ? 'Moderate'
      : 'Low';

  const eveningRiskLevel: ExposureRiskLevel = isSevereOrVeryPoor
    ? 'Critical'
    : isPoor
      ? 'High'
      : isModerate
        ? 'Moderate'
        : 'Low';

  const morningScore = Math.min(98, Math.max(20, Math.round(input.aqi * 0.21 + (isHighRiskGroup ? 8 : 0))));
  const afternoonScore = Math.min(85, Math.max(12, Math.round(input.aqi * 0.14)));
  const eveningScore = Math.min(96, Math.max(18, Math.round(input.aqi * 0.2)));

  const maskMorning =
    input.aqi > 200 || isHighRiskGroup
      ? 'Wear a fit-tested N95/FFP2 respirator with a pinched nose bridge for any outdoor time; cloth and surgical masks leak fine PM2.5.'
      : 'Use a well-fitted N95 mask near heavy traffic corridors; surgical masks are insufficient for fine winter particulates.';

  const commuteAdvice =
    input.commuteMode === 'Two-Wheeler'
      ? 'Two-wheeler riders face direct tailpipe PM2.5 plumes—wear a tight-seal N95 under your helmet and keep visor closed.'
      : input.commuteMode === 'Solo Car'
        ? 'Set cabin AC to recirculation mode with windows closed to cut in-cabin particulate infiltration by over 60%.'
        : input.commuteMode === 'Metro / Public Transit'
          ? 'Keep an N95 respirator on during last-mile walks and open-air station platforms.'
          : 'Maintain closed perimeter windows during peak morning rush hour and work in a filtered room.';

  const indoorHacks: IndoorHack[] = [
    {
      room: 'Kitchen',
      title: usesLpg
        ? 'Pre-Ventilate During Gas Cooking'
        : 'Control Steam & Aerosol Grease Spikes',
      actionSteps: usesLpg
        ? 'Turn on the kitchen exhaust fan 5 minutes before lighting the LPG burner and keep it running 10 minutes after cooking. Keep the kitchen door closed so NO2 and ultrafine cooking aerosols do not drift into sleeping areas.'
        : 'Run your chimney or exhaust during high-heat sautéing and cover pots with lids to reduce indoor PM2.5 spikes and shorten cooking duration.',
      effortLevel: 'Zero Cost',
      effectivenessRating: 'High',
    },
    {
      room: 'Bedroom',
      title: hasPurifier
        ? 'Run Purifier on Continuous Sealed Mode'
        : 'DIY Box-Fan HEPA / MERV-13 Filtration',
      actionSteps: hasPurifier
        ? 'Keep bedroom doors and windows sealed and run your HEPA purifier continuously at medium-high speed so clean air exchange keeps sleeping PM2.5 low without excessive noise.'
        : 'Tape a MERV-13 or HEPA replacement filter securely to the intake side of a standard household box fan to capture circulating PM2.5 at a fraction of commercial purifier cost.',
      effortLevel: hasPurifier ? 'Zero Cost' : 'Low Cost',
      effectivenessRating: 'Very High',
    },
    {
      room: 'Living Area',
      title: 'Wet Mopping Instead of Dry Sweeping',
      actionSteps:
        'Replace dry brooming and feather dusting with daily damp microfiber mopping. Dry sweeping re-suspends settled coarse and fine dust particles back into breathing height for hours.',
      effortLevel: 'Zero Cost',
      effectivenessRating: 'High',
    },
    {
      room: 'Windows & Entryway',
      title: 'Time Cross-Ventilation to Afternoon Mixing',
      actionSteps: isSevereOrVeryPoor
        ? 'Keep exterior windows sealed during morning and evening inversions, placing damp rolled towels along leaky window sills. Ventilate briefly for 15–20 minutes only around 1–3 PM if outdoor haze visibly lifts.'
        : 'Open cross-ventilation windows strictly during the warmest afternoon window (1–3:30 PM) when atmospheric mixing peaks, and seal them before sunset.',
      effortLevel: 'Zero Cost',
      effectivenessRating: 'Moderate',
    },
  ];

  const commuteSwap: SustainableSwap =
    input.commuteMode === 'Solo Car'
      ? {
          currentHabit: 'Solo daily car commute in winter congestion',
          sustainableSwap: 'Shift 2–3 days/week to Metro or carpooling',
          quantifiedImpactMetric: '~1.8 kg CO2 saved/day & ~35% lower corridor emissions',
          scientificExplanation:
            'Cold-start urban driving produces concentrated tailpipe PM2.5 and NOx; shifting trips to electric rail cuts per-passenger emissions sharply.',
        }
      : input.commuteMode === 'Two-Wheeler'
        ? {
            currentHabit: 'Unfiltered peak-hour two-wheeler riding',
            sustainableSwap: 'Use Metro / public transit on High-AQI days with N95 mask',
            quantifiedImpactMetric: '~65% lower personal PM2.5 inhalation per commute',
            scientificExplanation:
              'Enclosed electric transit shields riders from direct exhaust plumes at breathing height while eliminating two-wheeler tailpipe emissions.',
        }
        : {
            currentHabit: 'Running midday errands via multiple short vehicle trips',
            sustainableSwap: 'Batch errands into one afternoon trip or walkable route',
            quantifiedImpactMetric: '~1.1 kg CO2 saved/week & 40% lower cold-start emissions',
            scientificExplanation:
              'Catalytic converters operate inefficiently during short cold starts, emitting disproportionate hydrocarbons and particulates in the first 3 km.',
        };

  const sustainableSwaps: SustainableSwap[] = [
    commuteSwap,
    {
      currentHabit: 'Burning indoor incense, dhoop, or mosquito coils',
      sustainableSwap: 'Use window mesh screens and electric liquid vaporizers',
      quantifiedImpactMetric: 'Up to 60% reduction in indoor PM2.5 peaks',
      scientificExplanation:
        'Smoldering coils and incense undergo incomplete combustion, releasing dense sub-micron particulates and benzene directly into enclosed living spaces.',
    },
    {
      currentHabit: usesLpg
        ? 'Long open-flame simmering for daily meals'
        : 'Peak-hour high-temperature frying without lids',
      sustainableSwap: usesLpg
        ? 'Use a pressure cooker or electric kettle/induction for boiling'
        : 'Batch-cook staples with covered lids during off-peak hours',
      quantifiedImpactMetric: '~30% lower indoor NO2 & ~0.5 kg CO2 saved/day',
      scientificExplanation:
        'Pressurized and electric heating shortens combustion duration, minimizing indoor nitrogen dioxide accumulation and thermal particulate formation.',
    },
  ];

  return {
    summaryHeadline: `${band.category} air quality protection plan for ${input.city} (AQI ${input.aqi})`,
    clinicalAdvisory: `${band.healthSummary} Tailored for ${input.sensitivities.join(', ')} with ${input.commuteMode.toLowerCase()} transit.`,
    dailyRoutine: [
      {
        timeBlock: 'Morning (6–10 AM)',
        inversionContext:
          'Cold overnight ground surfaces create a shallow winter thermal inversion that traps vehicular and biomass PM2.5 near street level.',
        activityGuidance: isSevereOrVeryPoor
          ? `Avoid all outdoor walks, runs, or schoolyard waiting in ${input.city}. ${commuteAdvice}`
          : `Move outdoor exercise indoors until midday and keep sensitive household members inside during early rush hour. ${commuteAdvice}`,
        maskAdvice: maskMorning,
        exposureRiskLevel: morningRiskLevel,
        exposureRiskScore: morningScore,
      },
      {
        timeBlock: 'Afternoon (12–4 PM)',
        inversionContext:
          'Solar warming raises the atmospheric boundary layer, providing the day’s best vertical dispersion and lowest relative smog density.',
        activityGuidance: isSevereOrVeryPoor
          ? 'Keep strenuous exercise indoors even at midday; handle essential outdoor errands swiftly in this window.'
          : 'Schedule necessary outdoor errands or brief low-intensity walks during early afternoon while monitoring local haze.',
        maskAdvice:
          input.aqi > 200
            ? 'Continue wearing an N95 mask along busy roads despite improved midday visibility.'
            : 'Keep an N95 mask handy for roadside corridors; light protection suffices in open parks.',
        exposureRiskLevel: afternoonRiskLevel,
        exposureRiskScore: afternoonScore,
      },
      {
        timeBlock: 'Evening (6–10 PM)',
        inversionContext:
          'Rapid post-sunset cooling re-establishes the inversion lid just as evening commute traffic and heating emissions peak.',
        activityGuidance:
          'Return indoors before dusk, close exterior windows, and change outer clothes or wash face/hands after commuting to remove settled soot.',
        maskAdvice:
          input.aqi > 150
            ? 'N95 respirator strongly advised for any evening transit or outdoor errands; run indoor air filtration on high if available.'
            : 'Limit prolonged outdoor exposure near traffic junctions and keep windows shut.',
        exposureRiskLevel: eveningRiskLevel,
        exposureRiskScore: eveningScore,
      },
    ],
    indoorHacks,
    sustainableSwaps,
  };
}
