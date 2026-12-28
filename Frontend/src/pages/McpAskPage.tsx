import React, { useState } from 'react';
import { AlertCircle, Bot, Database, Send, Wrench } from 'lucide-react';
import { extractErrorMessage } from '../config/api';
import { aiMcpService } from '../services/aiMcp.service';
import { McpAskResult } from '../types';

const EXAMPLE_QUESTIONS = [
  'How many active vacations are there right now?',
  'What is the average price of the vacations?',
  'Which upcoming vacations are available for countries in Europe?',
  'Which vacations have the most likes?',
];

export const McpAskPage: React.FC = () => {
  const [question, setQuestion] = useState<string>('');
  const [result, setResult] = useState<McpAskResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  const submitQuestion = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;

    setIsLoading(true);
    setError('');
    try {
      const response = await aiMcpService.askMcpDatabase(trimmed);
      setResult(response);
    } catch (err) {
      setError(
        extractErrorMessage(err, 'Failed to query the MCP Server.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!question.trim()) return;
    await submitQuestion(question);
  };

  const showQuestionError = submitted && !question.trim();

  return (
    <div className="page-container narrow-container">
      <div className="ai-card">
        <div className="ai-card-header">
          <div className="ai-badge-icon mcp-icon" aria-hidden="true">
            <Bot size={24} />
          </div>
          <h1>Ask me anything about our vacations</h1>
          <p>
            Ask natural-language questions (in English or Hebrew) about live
            data stored in our MySQL database via our Backend{' '}
            <strong>Model Context Protocol (MCP)</strong> Server.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="mcp-question">Question</label>
            <textarea
              id="mcp-question"
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              aria-invalid={showQuestionError}
              className={showQuestionError ? 'input-invalid' : ''}
              placeholder="e.g. How many active vacations are there right now?"
              required
            />
            {showQuestionError && (
              <span className="field-error">
                <AlertCircle size={14} aria-hidden="true" />
                Please enter a question about our vacations.
              </span>
            )}
          </div>

          <div className="example-questions-list">
            <span className="quick-chips-label">Try an example question:</span>
            <div className="example-buttons">
              {EXAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="example-q-btn"
                  disabled={isLoading}
                  onClick={() => {
                    setQuestion(q);
                    setSubmitted(false);
                    void submitQuestion(q);
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={isLoading}
          >
            <Send size={16} aria-hidden="true" />
            <span>{isLoading ? 'Querying MCP Server...' : 'Ask'}</span>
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
            <span>Communicating with Backend MCP Server...</span>
          </div>
        )}

        {result && !isLoading && (
          <article className="mcp-result-panel" aria-live="polite">
            <div className="mcp-result-header">
              <div className="mcp-badge-row">
                <Database size={17} aria-hidden="true" />
                <span>MCP Server Response</span>
              </div>
              <span className="source-tag">
                {result.source === 'gemini-mcp'
                  ? 'Gemini + MCP Tools'
                  : 'MCP Protocol Direct'}
              </span>
            </div>

            <p className="mcp-question-echo">&ldquo;{result.question}&rdquo;</p>
            <div className="mcp-answer-body">{result.answer}</div>

            <div className="mcp-tools-footer">
              <Wrench size={14} aria-hidden="true" />
              <span>
                MCP Tools Registered:{' '}
                <code>{result.availableTools.join(', ')}</code>
              </span>
            </div>
          </article>
        )}
      </div>
    </div>
  );
};
