import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ImagePlus } from 'lucide-react';
import { extractErrorMessage } from '../config/api';
import { vacationsService } from '../services/vacations.service';
import { getTodayIsoString } from '../utils/formatters';

interface FormErrors {
  destination?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  price?: string;
  image?: string;
}

export const AddVacationPage: React.FC = () => {
  const navigate = useNavigate();
  const today = getTodayIsoString();

  const [destination, setDestination] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [price, setPrice] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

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
    } else if (startDate < today) {
      errors.startDate = 'Past dates are not allowed when creating a vacation.';
    }

    if (!endDate) {
      errors.endDate = 'End date is required.';
    } else if (startDate && endDate < startDate) {
      errors.endDate = 'End date cannot be earlier than start date.';
    } else if (endDate < today) {
      errors.endDate = 'End date cannot be in the past.';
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

    if (!imageFile) {
      errors.image = 'Cover image is required.';
    }

    return errors;
  };

  const errors = validate();
  const showError = (field: keyof FormErrors) =>
    Boolean((submitted || touched[field]) && errors[field]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setImageFile(file);
    setTouched((prev) => ({ ...prev, image: true }));
  };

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
      await vacationsService.createVacation({
        destination,
        description,
        startDate,
        endDate,
        price,
        image: imageFile,
      });
      navigate('/admin/vacations');
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Failed to create vacation.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="form-page">
      <div className="form-card">
        <div className="form-card-header">
          <h1>Add Vacation</h1>
          <p>Create a new vacation package in the catalog</p>
        </div>

        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="add-destination">Destination</label>
            <input
              id="add-destination"
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, destination: true }))}
              aria-invalid={showError('destination')}
              className={showError('destination') ? 'input-invalid' : ''}
              placeholder="e.g. Vienna, Austria"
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
            <label htmlFor="add-description">Description</label>
            <textarea
              id="add-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
              aria-invalid={showError('description')}
              className={showError('description') ? 'input-invalid' : ''}
              placeholder="Describe highlights, activities, and accommodations..."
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
              <label htmlFor="add-start-date">Start On</label>
              <input
                id="add-start-date"
                type="date"
                min={today}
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
              <label htmlFor="add-end-date">End On</label>
              <input
                id="add-end-date"
                type="date"
                min={startDate && startDate >= today ? startDate : today}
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
            <label htmlFor="add-price">Price (USD)</label>
            <span className="field-hint">Allowed range: $0 to $10,000</span>
            <div className="price-input-wrapper">
              <span className="currency-prefix" aria-hidden="true">
                $
              </span>
              <input
                id="add-price"
                type="number"
                min={0}
                max={10000}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, price: true }))}
                aria-invalid={showError('price')}
                className={showError('price') ? 'input-invalid' : ''}
                placeholder="1450"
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
            <label htmlFor="add-cover-image">Cover Image</label>
            <label
              htmlFor="add-cover-image"
              className={`image-dropzone ${showError('image') ? 'dropzone-invalid' : ''}`}
            >
              {previewUrl ? (
                <div className="image-preview-box">
                  <img src={previewUrl} alt="Selected cover preview" />
                  <span className="image-overlay-badge">Change Image</span>
                </div>
              ) : (
                <div className="image-placeholder-box">
                  <ImagePlus size={32} aria-hidden="true" />
                  <span>Select Image</span>
                  <small>JPG, PNG, WEBP or GIF (max 5 MB)</small>
                </div>
              )}
            </label>
            <input
              id="add-cover-image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageChange}
              className="sr-only-file-input"
            />
            {showError('image') && (
              <span className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.image}
              </span>
            )}
          </div>

          <div className="form-actions-stack">
            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving Vacation...' : 'Add Vacation'}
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
