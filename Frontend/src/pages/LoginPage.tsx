import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, LogIn } from 'lucide-react';
import { extractErrorMessage } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { isValidEmailFormat } from '../utils/formatters';

interface FieldErrors {
  email?: string;
  password?: string;
}

export const LoginPage: React.FC = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();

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
      const loggedInUser = await login({
        email: email.trim(),
        password,
      });
      navigate(
        loggedInUser.role === 'admin' ? '/admin/vacations' : '/vacations',
        { replace: true }
      );
    } catch (err) {
      setServerError(
        extractErrorMessage(err, 'Incorrect email or password.')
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
            <LogIn size={24} />
          </div>
          <h1>Login</h1>
          <p>Sign in to browse vacations, AI guides, and MCP insights</p>
        </div>

        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              aria-invalid={showError('email')}
              aria-describedby={showError('email') ? 'err-login-email' : undefined}
              className={showError('email') ? 'input-invalid' : ''}
              placeholder="you@example.com"
              required
            />
            {showError('email') && (
              <span id="err-login-email" className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.email}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
              aria-invalid={showError('password')}
              aria-describedby={
                showError('password') ? 'err-login-password' : undefined
              }
              className={showError('password') ? 'input-invalid' : ''}
              placeholder="Enter your password"
              minLength={4}
              required
            />
            {showError('password') && (
              <span id="err-login-password" className="field-error">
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
            {isSubmitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <p className="auth-switch">
          Don&apos;t have an account? <Link to="/register">Register now</Link>
        </p>
      </div>
    </section>
  );
};
