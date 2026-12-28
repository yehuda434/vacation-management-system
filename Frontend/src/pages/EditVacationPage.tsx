import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { extractErrorMessage, getVacationImageUrl } from '../config/api';
import { vacationsService } from '../services/vacations.service';

interface FormErrors {
  destination?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  price?: string;
}

export const EditVacationPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [destination, setDestination] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [price, setPrice] = useState('');
  const [existingImageName, setExistingImageName] = useState('');

  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newPreviewUrl, setNewPreviewUrl] = useState<string>('');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const vacationId = Number(id);
    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      setLoadError('Invalid vacation ID.');
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    vacationsService
      .getVacationById(vacationId)
      .then((data) => {
        if (!isMounted) return;
        setDestination(data.destination);
        setDescription(data.description);
        setStartDate(data.startDate.slice(0, 10));
        setEndDate(data.endDate.slice(0, 10));
        setPrice(String(data.price));
        setExistingImageName(data.imageName);
      })
      .catch((err) => {
        if (!isMounted) return;
        setLoadError(extractErrorMessage(err, 'Could not load vacation details.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (!newImageFile) {
      setNewPreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(newImageFile);
    setNewPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [newImageFile]);

  const validate = (): FormErrors => {
    const errors: FormErrors = {};

    if (!destination.trim()) {
      errors.destination = 'Destination is required.';
    } else if (destination.trim().length > 100) {
      errors.destination = 'Destination must not exceed 100 characters.';
    }

    if (!description.trim()) {
      errors.description = 'Description is required.';
    }

    if (!startDate) {
      errors.startDate = 'Start date is required.';
    }

    if (!endDate) {
      errors.endDate = 'End date is required.';
    } else if (startDate && endDate < startDate) {
      errors.endDate = 'End date cannot be earlier than start date.';
    }

    if (price.trim() === '') {
      errors.price = 'Price is required.';
    } else {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        errors.price = 'Price cannot be negative.';
      } else if (numericPrice > 10000) {
        errors.price = 'Price cannot exceed $10,000.';
      }
    }

    return errors;
  };

  const errors = validate();
  const showError = (field: keyof FormErrors) =>
    Boolean((submitted || touched[field]) && errors[field]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError('');

    const currentErrors = validate();
    if (Object.keys(currentErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await vacationsService.updateVacation(Number(id), {
        destination,
        description,
        startDate,
        endDate,
        price,
        image: newImageFile,
      });
      navigate('/admin/vacations');
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Failed to update vacation.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-block" role="status" aria-live="polite">
        <div className="spinner" />
        <span>Loading vacation details...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="page-container">
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{loadError}</span>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => navigate('/admin/vacations')}
        >
          Back to Manage Vacations
        </button>
      </div>
    );
  }

  const displayedImageUrl =
    newPreviewUrl || getVacationImageUrl(existingImageName);

  return (
    <section className="form-page">
      <div className="form-card">
        <div className="form-card-header">
          <h1>Edit Vacation</h1>
          <p>Update details or optionally replace the cover photo</p>
        </div>

        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="edit-destination">Destination</label>
            <input
              id="edit-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, destination: true }))}
              aria-invalid={showError('destination')}
              className={showError('destination') ? 'input-invalid' : ''}
              required
            />
            {showError('destination') && (
              <span className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.destination}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-description">Description</label>
            <textarea
              id="edit-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
              aria-invalid={showError('description')}
              className={showError('description') ? 'input-invalid' : ''}
              required
            />
            {showError('description') && (
              <span className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.description}
              </span>
            )}
          </div>

          <div className="form-row-two">
            <div className="form-group">
              <label htmlFor="edit-start-date">Start On</label>
              <input
                id="edit-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, startDate: true }))}
                aria-invalid={showError('startDate')}
                className={showError('startDate') ? 'input-invalid' : ''}
                required
              />
              {showError('startDate') && (
                <span className="field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  {errors.startDate}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="edit-end-date">End On</label>
              <input
                id="edit-end-date"
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, endDate: true }))}
                aria-invalid={showError('endDate')}
                className={showError('endDate') ? 'input-invalid' : ''}
                required
              />
              {showError('endDate') && (
                <span className="field-error">
                  <AlertCircle size={14} aria-hidden="true" />
                  {errors.endDate}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="edit-price">Price (USD)</label>
            <span className="field-hint">Allowed range: $0 to $10,000</span>
            <div className="price-input-wrapper">
              <span className="currency-prefix" aria-hidden="true">
                $
              </span>
              <input
                id="edit-price"
                type="number"
                min={0}
                max={10000}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, price: true }))}
                aria-invalid={showError('price')}
                className={showError('price') ? 'input-invalid' : ''}
                required
              />
            </div>
            {showError('price') && (
              <span className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.price}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-cover-image">
              Cover Image <span className="optional-tag">(Optional replacement)</span>
            </label>
            <label htmlFor="edit-cover-image" className="image-dropzone">
              <div className="image-preview-box">
                <img src={displayedImageUrl} alt={destination || 'Cover preview'} />
                <span className="image-overlay-badge">Change Image</span>
              </div>
            </label>
            <input
              id="edit-cover-image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => setNewImageFile(e.target.files?.[0] ?? null)}
              className="sr-only-file-input"
            />
          </div>

          <div className="form-actions-stack">
            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Updating...' : 'Update'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              disabled={isSubmitting}
              onClick={() => navigate('/admin/vacations')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
