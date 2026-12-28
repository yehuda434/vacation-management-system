import React, { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Vacation } from '../types';

interface ConfirmDeleteModalProps {
  vacation: Vacation | null;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  vacation,
  isDeleting,
  onConfirm,
  onCancel,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (vacation) {
      if (!dialog.open) {
        dialog.showModal();
        cancelBtnRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [vacation]);

  const handleDialogClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    if (!isDeleting && vacation) {
      onCancel();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-delete-title"
      onClose={handleDialogClose}
    >
      {vacation && (
        <div className="confirm-dialog-content">
          <div className="confirm-icon-wrap" aria-hidden="true">
            <AlertTriangle size={28} />
          </div>
          <h1 id="confirm-delete-title" className="confirm-dialog-title">
            Delete Vacation?
          </h1>
          <p className="confirm-dialog-text">
            Are you sure you want to permanently delete{' '}
            <strong>{vacation.destination}</strong>? This action will also remove
            all associated likes and cannot be undone.
          </p>
          <div className="confirm-dialog-actions">
            <button
              ref={cancelBtnRef}
              type="button"
              className="btn btn-secondary"
              disabled={isDeleting}
              onClick={onCancel}
              autoFocus
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={isDeleting}
              onClick={onConfirm}
            >
              {isDeleting ? 'Deleting...' : 'Yes, Delete Vacation'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
};
