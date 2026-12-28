import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Lightbulb,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { extractErrorMessage } from '../config/api';
import { aiMcpService } from '../services/aiMcp.service';
import { AiRecommendationResult } from '../types';

const SUGGESTED_DESTINATIONS = [
  'Rhodes',
  'Rome',
  'Tokyo',
  'Paris',
  'Swiss Alps',
  'Maui, Hawaii',
];

export const AiRecommendationPage: React.FC = () => {
  const [destination, setDestination] = useState<string>('');
  const [result, setResult] = useState<AiRecommendationResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  const requestRecommendation = async (targetDestination: string) => {
    const trimmed = targetDestination.trim();
    if (!trimmed) return;

    setIsLoading(true);
    setError('');
    try {
      const recommendation =
        await aiMcpService.getDestinationRecommendation(trimmed);
      setResult(recommendation);
    } catch (err) {
      setError(
        extractErrorMessage(err, 'Could not generate AI travel recommendation.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!destination.trim()) return;
    await requestRecommendation(destination);
  };

  const showDestinationError = submitted && !destination.trim();

  return (
    <div className="page-container narrow-container">
      <div className="ai-card">
        <div className="ai-card-header">
          <div className="ai-badge-icon" aria-hidden="true">
            <Sparkles size={24} />
          </div>
          <h1>AI Recommendation</h1>
          <p>
            Enter any travel destination around the globe to generate a tailored
            vacation itinerary and insider highlights powered by Google Gemini.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="ai-destination">Destination</label>
            <input
              id="ai-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              aria-invalid={showDestinationError}
              className={showDestinationError ? 'input-invalid' : ''}
              placeholder="e.g. Rhodes, Kyoto, Barcelona..."
              required
            />
            {showDestinationError && (
              <span className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                Please enter a destination first.
              </span>
            )}
          </div>

          <div className="quick-chips">
            <span className="quick-chips-label">Popular ideas:</span>
            {SUGGESTED_DESTINATIONS.map((place) => (
              <button
                key={place}
                type="button"
                className="chip-btn"
                disabled={isLoading}
                onClick={() => {
                  setDestination(place);
                  setSubmitted(false);
                  void requestRecommendation(place);
                }}
              >
                {place}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={isLoading}
          >
            {isLoading ? 'Generating Recommendation...' : 'Get Recommendation'}
          </button>
        </form>

        {error && (
          <div className="alert alert-error mt-4" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {isLoading && (
          <div className="loading-block" role="status" aria-live="polite">
            <div className="spinner" />
            <span>Crafting personalized travel guide...</span>
          </div>
        )}

        {result && !isLoading && (
          <article className="ai-result-panel" aria-live="polite">
            <div className="ai-result-top">
              <h2>
                <MapPin size={20} aria-hidden="true" />
                <span>{result.title}</span>
              </h2>
              <span className="source-tag">
                {result.source === 'gemini' ? 'Google Gemini AI' : 'Smart Travel Guide'}
              </span>
            </div>

            <h3 className="ai-subtitle">{result.subtitle}</h3>
            <p className="ai-overview">{result.overview}</p>

            <div className="ai-highlights-box">
              <h4>Highlights:</h4>
              <ul>
                {result.highlights.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="ai-meta-footer">
              {result.travelTip && (
                <div className="ai-tip-box">
                  <Lightbulb size={18} aria-hidden="true" />
                  <p>
                    <strong>Tip:</strong> {result.travelTip}
                  </p>
                </div>
              )}
              {result.bestTimeToVisit && (
                <div className="ai-season-box">
                  <Calendar size={16} aria-hidden="true" />
                  <span>
                    <strong>Best time to visit:</strong> {result.bestTimeToVisit}
                  </span>
                </div>
              )}
            </div>
          </article>
        )}
      </div>
    </div>
  );
};
