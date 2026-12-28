import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, BarChart3, CheckCircle2, PlusCircle } from 'lucide-react';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { Pagination } from '../components/Pagination';
import { VacationCard } from '../components/VacationCard';
import { extractErrorMessage } from '../config/api';
import { vacationsService } from '../services/vacations.service';
import { PaginationMeta, Vacation } from '../types';

export const AdminVacationsPage: React.FC = () => {
  const navigate = useNavigate();

  const [vacations, setVacations] = useState<Vacation[]>([]);
  const [page, setPage] = useState<number>(1);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    totalItems: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const [targetToDelete, setTargetToDelete] = useState<Vacation | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const loadVacations = useCallback(async (targetPage: number) => {
    setIsLoading(true);
    setError('');
    try {
      const res = await vacationsService.getVacations(targetPage, 'all', 9);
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
  }, []);

  useEffect(() => {
    void loadVacations(page);
  }, [page, loadVacations]);

  const handleConfirmDelete = async () => {
    if (!targetToDelete) return;
    setIsDeleting(true);
    setError('');
    try {
      const deletedName = targetToDelete.destination;
      await vacationsService.deleteVacation(targetToDelete.id);
      setTargetToDelete(null);
      setSuccessMessage(`"${deletedName}" was deleted successfully.`);
      await loadVacations(page);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete vacation.'));
      setTargetToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-hero admin-hero">
        <div>
          <h1>Admin Vacations Management</h1>
          <p>
            Add new destinations, edit vacation details, or remove packages from
            the catalog.
          </p>
        </div>
        <div className="admin-hero-actions">
          <Link to="/admin/reports" className="btn btn-secondary">
            <BarChart3 size={18} aria-hidden="true" />
            <span>View Reports</span>
          </Link>
          <Link to="/admin/vacations/new" className="btn btn-primary">
            <PlusCircle size={18} aria-hidden="true" />
            <span>Add New Vacation</span>
          </Link>
        </div>
      </div>

      {successMessage && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="loading-block" role="status" aria-live="polite">
          <div className="spinner" />
          <span>Loading vacation catalog...</span>
        </div>
      ) : vacations.length === 0 ? (
        <div className="empty-state">
          <h2>No vacations in the catalog yet</h2>
          <p>Get started by adding your first vacation package.</p>
          <Link to="/admin/vacations/new" className="btn btn-primary">
            Add First Vacation
          </Link>
        </div>
      ) : (
        <>
          <div className="vacations-grid">
            {vacations.map((vacation) => (
              <VacationCard
                key={vacation.id}
                vacation={vacation}
                mode="admin"
                onEdit={(item) => navigate(`/admin/vacations/edit/${item.id}`)}
                onDelete={(item) => {
                  setSuccessMessage('');
                  setTargetToDelete(item);
                }}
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

      <ConfirmDeleteModal
        vacation={targetToDelete}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTargetToDelete(null)}
      />
    </div>
  );
};
