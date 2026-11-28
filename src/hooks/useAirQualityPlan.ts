import { useCallback, useEffect, useRef, useState } from 'react';
import { COPY_FEEDBACK_DURATION_MS } from '../constants/config';
import { generateAirQualityPlan } from '../services/geminiService';
import {
  AirQualityInput,
  DEFAULT_INPUT,
  DEMO_SCENARIO_INPUT,
  PlanGenerationResult,
} from '../types/airQuality';
import { formatPlanAsPlainText } from '../utils/aqiHelpers';

export interface UseAirQualityPlanReturn {
  input: AirQualityInput;
  setInput: React.Dispatch<React.SetStateAction<AirQualityInput>>;
  result: PlanGenerationResult | null;
  isLoading: boolean;
  error: string | null;
  copied: boolean;
  handleSubmit: () => void;
  handleLoadDemo: () => void;
  handleCopyPlan: () => Promise<void>;
  handlePrint: () => void;
}

/**
 * Custom hook encapsulating household air profile state, Gemini plan generation,
 * offline fallback/error handling, clipboard export, and print actions.
 */
export function useAirQualityPlan(): UseAirQualityPlanReturn {
  const [input, setInput] = useState<AirQualityInput>(DEFAULT_INPUT);
  const [result, setResult] = useState<PlanGenerationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const runGeneration = useCallback(async (targetInput: AirQualityInput) => {
    setIsLoading(true);
    setError(null);
    setCopied(false);

    try {
      const generated = await generateAirQualityPlan(targetInput);
      setResult(generated);
      setInput(generated.normalizedInput);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to generate your air quality action plan. Please try again.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSubmit = useCallback(() => {
    void runGeneration(input);
  }, [input, runGeneration]);

  const handleLoadDemo = useCallback(() => {
    setInput(DEMO_SCENARIO_INPUT);
    void runGeneration(DEMO_SCENARIO_INPUT);
  }, [runGeneration]);

  const handleCopyPlan = useCallback(async () => {
    if (!result) return;
    const plainText = formatPlanAsPlainText(result.normalizedInput, result.plan);
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, COPY_FEEDBACK_DURATION_MS);
    } catch {
      setError('Clipboard access was denied. Use Print / Save PDF to export your plan.');
    }
  }, [result]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  return {
    input,
    setInput,
    result,
    isLoading,
    error,
    copied,
    handleSubmit,
    handleLoadDemo,
    handleCopyPlan,
    handlePrint,
  };
}
