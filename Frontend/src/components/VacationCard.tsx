import React from 'react';
import { Calendar, Heart, Pencil, Trash2 } from 'lucide-react';
import { getVacationImageUrl } from '../config/api';
import { Vacation } from '../types';
import {
  formatCurrency,
  formatDisplayDate,
  getVacationStatus,
} from '../utils/formatters';

interface VacationCardProps {
  vacation: Vacation;
  mode: 'user' | 'admin';
  onToggleLike?: (vacation: Vacation) => void;
  onEdit?: (vacation: Vacation) => void;
  onDelete?: (vacation: Vacation) => void;
  isLikePending?: boolean;
}

export const VacationCard: React.FC<VacationCardProps> = ({
  vacation,
  mode,
  onToggleLike,
  onEdit,
  onDelete,
  isLikePending = false,
}) => {
  const status = getVacationStatus(vacation.startDate, vacation.endDate);

  const statusLabel =
    status === 'active'
      ? 'Active Now'
      : status === 'upcoming'
        ? 'Upcoming'
        : 'Ended';

  return (
    <article className="vacation-card">
      <div className="vacation-card-media">
        <img
          src={getVacationImageUrl(vacation.imageName)}
          alt={vacation.destination}
          className="vacation-card-img"
          loading="lazy"
        />
        <div className="vacation-card-overlay" />

        {mode === 'user' && onToggleLike && (
          <div className="vacation-card-top-actions">
            <button
              type="button"
              onClick={() => onToggleLike(vacation)}
              disabled={isLikePending}
              aria-pressed={vacation.isLiked}
              aria-label={
                vacation.isLiked
                  ? `Unlike ${vacation.destination} (${vacation.likesCount} likes)`
                  : `Like ${vacation.destination} (${vacation.likesCount} likes)`
              }
              className={`like-pill-btn ${vacation.isLiked ? 'is-liked' : ''}`}
            >
              <Heart
                size={15}
                fill={vacation.isLiked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span>Like {vacation.likesCount}</span>
            </button>
          </div>
        )}

        {mode === 'admin' && (
          <div className="vacation-card-top-actions">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(vacation)}
                className="admin-card-btn edit-btn"
                aria-label={`Edit ${vacation.destination}`}
              >
                <Pencil size={14} aria-hidden="true" />
                <span>Edit</span>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(vacation)}
                className="admin-card-btn delete-btn"
                aria-label={`Delete ${vacation.destination}`}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}

        <span className={`status-chip status-${status}`}>{statusLabel}</span>
        <h2 className="vacation-card-destination">{vacation.destination}</h2>
      </div>

      <div className="vacation-card-dates">
        <Calendar size={16} aria-hidden="true" />
        <span>
          {formatDisplayDate(vacation.startDate)} -{' '}
          {formatDisplayDate(vacation.endDate)}
        </span>
      </div>

      <div className="vacation-card-body">
        <p className="vacation-card-description">{vacation.description}</p>
        <div className="vacation-card-price">
          {formatCurrency(vacation.price)}
        </div>
      </div>
    </article>
  );
};
