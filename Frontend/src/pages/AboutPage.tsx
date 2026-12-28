import React, { useState } from 'react';
import {
  BarChart3,
  Bot,
  Code2,
  Container,
  Database,
  Globe,
  Layers,
  Lock,
  Server,
  Sparkles,
} from 'lucide-react';
import developerPhoto from '../assets/yehuda-chachamov.jpg';

const TECH_STACK = [
  { name: 'TypeScript (End-to-End)', category: 'Language' },
  { name: 'React 18 + Vite', category: 'Frontend' },
  { name: 'React Router v6', category: 'Navigation' },
  { name: 'Node.js + Express', category: 'Backend REST API' },
  { name: 'MySQL 8.0 (mysql2)', category: 'Relational Database' },
  { name: 'JWT + bcryptjs', category: 'Authentication & RBAC' },
  { name: 'Google Gemini AI', category: 'Generative AI' },
  { name: 'Model Context Protocol (MCP)', category: 'AI-Database Bridge' },
  { name: 'Recharts + CSV (UTF-8 BOM)', category: 'Analytics & Reporting' },
  { name: 'Docker & Docker Compose', category: 'Containerization' },
];

export const AboutPage: React.FC = () => {
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  return (
    <div className="page-container about-page">
      <section className="about-hero-card">
        <span className="eyebrow-tag">Project 03 • Full Stack Web Development</span>
        <h1>About HorizonVacations</h1>
        <p>
          <strong>HorizonVacations</strong> is a full-stack Vacation Management
          &amp; Discovery platform built end-to-end with strict{' '}
          <strong>TypeScript</strong>. It delivers a seamless experience for
          travelers discovering and saving dream destinations, alongside a
          dedicated administration suite with analytics, Excel-ready CSV
          reporting, generative AI travel planning, and live Model Context
          Protocol (MCP) database intelligence.
        </p>
      </section>

      <section className="about-features-grid" aria-label="Core System Capabilities">
        <article className="feature-box">
          <div className="feature-icon" aria-hidden="true">
            <Globe size={22} />
          </div>
          <h2>Curated Vacation Discovery</h2>
          <p>
            Chronologically sorted destination cards with 9-per-page pagination
            and instant filtering by All, Liked, Active Now, and Upcoming
            getaways.
          </p>
        </article>

        <article className="feature-box">
          <div className="feature-icon" aria-hidden="true">
            <Lock size={22} />
          </div>
          <h2>Role-Based Security (RBAC)</h2>
          <p>
            Stateless JWT authentication with encrypted passwords separating
            Regular Users (Likes &amp; discovery) from Administrators (catalog
            CRUD &amp; reporting).
          </p>
        </article>

        <article className="feature-box">
          <div className="feature-icon" aria-hidden="true">
            <Sparkles size={22} />
          </div>
          <h2>Gemini AI &amp; MCP Server</h2>
          <p>
            Tailored travel itineraries generated with Google Gemini plus a
            Backend MCP Server answering live natural-language questions over
            MySQL data.
          </p>
        </article>

        <article className="feature-box">
          <div className="feature-icon" aria-hidden="true">
            <BarChart3 size={22} />
          </div>
          <h2>Visual Analytics &amp; CSV Export</h2>
          <p>
            Interactive destination popularity bar charts and one-click RFC-4180
            UTF-8 BOM CSV export engineered to open cleanly in Microsoft Excel.
          </p>
        </article>
      </section>

      <div className="about-bottom-grid">
        <section className="developer-card">
          <div className="developer-photo-frame">
            {!imgFailed ? (
              <img
                src={developerPhoto}
                alt="Yehuda Chachamov – Full Stack Developer"
                className="developer-photo"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <div className="developer-avatar-fallback" aria-label="Yehuda Chachamov">
                <span>YC</span>
              </div>
            )}
          </div>

          <div className="developer-details">
            <span className="developer-role-badge">
              <Code2 size={14} aria-hidden="true" />
              Lead Developer
            </span>
            <h2>Yehuda Chachamov</h2>
            <p className="developer-subtitle">
              Full Stack Web Developer • John Bryce Training
            </p>
            <p className="developer-bio">
              Passionate about clean software architecture, type-safe TypeScript
              engineering across Node.js and React, relational database design,
              and integrating modern AI &amp; MCP workflows into reliable
              production-grade web applications.
            </p>
            <div className="developer-highlights">
              <span>
                <Server size={15} aria-hidden="true" /> Node.js &amp; Express TS
              </span>
              <span>
                <Layers size={15} aria-hidden="true" /> React &amp; TypeScript
              </span>
              <span>
                <Database size={15} aria-hidden="true" /> MySQL Architecture
              </span>
              <span>
                <Bot size={15} aria-hidden="true" /> Gemini &amp; MCP SDK
              </span>
              <span>
                <Container size={15} aria-hidden="true" /> Docker Compose
              </span>
            </div>
          </div>
        </section>

        <section className="tech-stack-card">
          <h2>Technology Stack</h2>
          <p className="tech-stack-intro">
            Engineered strictly in TypeScript across every layer of the stack:
          </p>
          <ul className="tech-badge-list">
            {TECH_STACK.map((tech) => (
              <li key={tech.name} className="tech-badge-item">
                <strong>{tech.name}</strong>
                <span>{tech.category}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
