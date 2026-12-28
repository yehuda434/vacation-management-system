import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Compass,
  Heart,
  PlayCircle,
} from 'lucide-react';
import { Pagination } from '../components/Pagination';
import { VacationCard } from '../components/VacationCard';
import { extractErrorMessage } from '../config/api';
import { vacationsService } from '../services/vacations.service';
import { PaginationMeta, Vacation, VacationFilter } from '../types';

const FILTER_OPTIONS: Array<{
  key: VacationFilter;
  label: string;
  icon: React.ReactNode;
}> = [
  { key: 'all', label: 'All Vacations', icon: <Compass size={16} /> },
  { key: 'liked', label: 'Liked by Me', icon: <Heart size={16} /> },
  { key: 'active', label: 'Active Now', icon: <PlayCircle size={16} /> },
  { key: 'upcoming', label: 'Upcoming', icon: <CalendarClock size={16} /> },
];

export const VacationsPage: React.FC = () => {
  const [vacations, setVacations] = useState<Vacation[]>([]);
  const [filter, setFilter] = useState<VacationFilter>('all');
  const [page, setPage] = useState<number>(1);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    totalItems: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [pendingLikes, setPendingLikes] = useState<Record<number, boolean>>({});

  const loadVacations = useCallback(
    async (targetPage: number, targetFilter: VacationFilter) => {
      setIsLoading(true);
      setError('');
      try {
        const res = await vacationsService.getVacations(targetPage, targetFilter, 9);
        setVacations(res.vacations);
        setPagination(res.pagination);
        if (res.pagination.page !== targetPage) {
          setPage(res.pagination.page);
        }
      } catch (err) {
        setError(extractErrorMessage(err, 'Unable to load vacations.'));
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadVacations(page, filter);
  }, [page, filter, loadVacations]);

  const handleFilterChange = (nextFilter: VacationFilter) => {
    if (nextFilter === filter) return;
    setFilter(nextFilter);
    setPage(1);
  };

  const handleToggleLike = async (vacation: Vacation) => {
    if (pendingLikes[vacation.id]) return;

    setPendingLikes((prev) => ({ ...prev, [vacation.id]: true }));
    try {
      const updated = vacation.isLiked
        ? await vacationsService.unlikeVacation(vacation.id)
        : await vacationsService.likeVacation(vacation.id);

      if (filter === 'liked' && !updated.isLiked) {
        await loadVacations(page, filter);
      } else {
        setVacations((prev) =>
          prev.map((item) =>
            item.id === vacation.id
              ? {
                  ...item,
                  isLiked: updated.isLiked,
                  likesCount: updated.likesCount,
                }
              : item
          )
        );
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update like status.'));
    } finally {
      setPendingLikes((prev) => ({ ...prev, [vacation.id]: false }));
    }
  };

  return (
    <div className="page-container">
      <div className="page-hero">
        <div>
          <h1>Explore Dream Vacations</h1>
          <p>
            Discover curated getaways sorted chronologically and save your
            favorites with a single click.
          </p>
        </div>
        <div className="results-badge">
          {pagination.totalItems}{' '}
          {pagination.totalItems === 1 ? 'Vacation' : 'Vacations'}
        </div>
      </div>

      <div className="filters-toolbar" role="group" aria-label="Filter vacations">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => handleFilterChange(opt.key)}
            aria-pressed={filter === opt.key}
            className={`filter-chip ${filter === opt.key ? 'active' : ''}`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="loading-block" role="status" aria-live="polite">
          <div className="spinner" />
          <span>Loading vacations...</span>
        </div>
      ) : vacations.length === 0 ? (
        <div className="empty-state">
          <h2>No vacations match this filter</h2>
          <p>
            {filter === 'liked'
              ? 'You have not liked any vacations yet. Click "All Vacations" to explore and mark your favorites!'
              : 'Try selecting another filter or view all vacations.'}
          </p>
          {filter !== 'all' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleFilterChange('all')}
            >
              Show All Vacations
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="vacations-grid">
            {vacations.map((vacation) => (
              <VacationCard
                key={vacation.id}
                vacation={vacation}
                mode="user"
                onToggleLike={handleToggleLike}
                isLikePending={Boolean(pendingLikes[vacation.id])}
              />
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}
    </div>
  );
};
