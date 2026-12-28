import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, UserPlus } from 'lucide-react';
import { extractErrorMessage } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { isValidEmailFormat } from '../utils/formatters';

interface FieldErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
}

export const RegisterPage: React.FC = () => {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/vacations' : '/vacations'}
        replace
      />
    );
  }

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!firstName.trim()) {
      errors.firstName = 'First name is required.';
    }
    if (!lastName.trim()) {
      errors.lastName = 'Last name is required.';
    }
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!isValidEmailFormat(email)) {
      errors.email = 'Enter a valid email address in the format you@example.com.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 4) {
      errors.password = 'Password must be at least 4 characters long.';
    }
    return errors;
  };

  const errors = validate();
  const showError = (field: keyof FieldErrors) =>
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
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });
      navigate('/vacations', { replace: true });
    } catch (err) {
      setServerError(
        extractErrorMessage(err, 'Registration failed. Please check your details.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon" aria-hidden="true">
            <UserPlus size={24} />
          </div>
          <h1>Register</h1>
          <p>Create your account to explore and save dream vacations</p>
        </div>

        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="reg-first-name">First Name</label>
            <input
              id="reg-first-name"
              type="text"
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, firstName: true }))}
              aria-invalid={showError('firstName')}
              aria-describedby={showError('firstName') ? 'err-first-name' : undefined}
              className={showError('firstName') ? 'input-invalid' : ''}
              placeholder="e.g. Yehuda"
              required
            />
            {showError('firstName') && (
              <span id="err-first-name" className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.firstName}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-last-name">Last Name</label>
            <input
              id="reg-last-name"
              type="text"
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, lastName: true }))}
              aria-invalid={showError('lastName')}
              aria-describedby={showError('lastName') ? 'err-last-name' : undefined}
              className={showError('lastName') ? 'input-invalid' : ''}
              placeholder="e.g. Chachamov"
              required
            />
            {showError('lastName') && (
              <span id="err-last-name" className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.lastName}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              aria-invalid={showError('email')}
              aria-describedby={showError('email') ? 'err-reg-email' : undefined}
              className={showError('email') ? 'input-invalid' : ''}
              placeholder="you@example.com"
              required
            />
            {showError('email') && (
              <span id="err-reg-email" className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <span id="reg-password-hint" className="field-hint">
              Must contain at least 4 characters
            </span>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              aria-invalid={showError('password')}
              aria-describedby={
                showError('password')
                  ? 'reg-password-hint err-reg-password'
                  : 'reg-password-hint'
              }
              className={showError('password') ? 'input-invalid' : ''}
              placeholder="At least 4 characters"
              minLength={4}
              required
            />
            {showError('password') && (
              <span id="err-reg-password" className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.password}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="auth-switch">
          Already a member? <Link to="/login">Login</Link>
        </p>
      </div>
    </section>
  );
};
