import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Check, Download, FileText, Layers, PencilLine } from 'lucide-react';
import './Landing.css';

const features = [
    { icon: PencilLine, title: 'Write with structure', copy: 'Work through guided sections for experience, education, projects, and skills.' },
    { icon: Layers, title: 'Make it yours', copy: 'Switch between five professional layouts and see changes as you edit.' },
    { icon: Download, title: 'Take it with you', copy: 'Export a polished PDF for your next application, straight from the editor.' },
];

function SampleResume() {
    return (
        <div className="sample-stage" id="sample" aria-label="Example resume">
            <div className="sample-stage-label"><span /> Live preview</div>
            <article className="sample-paper">
                <div className="sample-person">
                    <h2>Alex Morgan</h2>
                    <p>Product Designer</p>
                    <small>Brooklyn, NY · alex@example.com</small>
                </div>
                <section>
                    <h3>Profile</h3>
                    <p>Product designer with six years of experience turning complex workflows into clear, accessible digital products.</p>
                </section>
                <section>
                    <h3>Experience</h3>
                    <div className="sample-role"><strong>Senior Product Designer</strong><span>2022 – Present</span></div>
                    <p className="sample-company">Studio North</p>
                    <ul>
                        <li>Led a redesign of onboarding that increased completion by 24%.</li>
                        <li>Built reusable components for a cross-functional design system.</li>
                    </ul>
                    <div className="sample-role"><strong>Product Designer</strong><span>2019 – 2022</span></div>
                    <p className="sample-company">Fieldwork Labs</p>
                </section>
                <section>
                    <h3>Skills</h3>
                    <p>Product strategy · Prototyping · User research · Figma</p>
                </section>
            </article>
            <div className="sample-caption"><FileText size={15} /> Sample resume <span>Classic layout</span></div>
        </div>
    );
}

export default function Landing() {
    return (
        <div className="landing">
            <header className="site-header">
                <div className="site-nav landing-width">
                    <Link className="site-brand" to="/"><span className="site-mark"><FileText size={19} /></span> ELITE<span>cv</span></Link>
                    <nav aria-label="Main navigation">
                        <Link className="site-nav-link" to="/career">Career tools</Link>
                        <Link className="site-nav-link" to="/login">Sign in</Link>
                        <Link className="site-button site-button-dark" to="/login" state={{ from: '/builder/new' }}>Open builder <ArrowRight size={16} /></Link>
                    </nav>
                </div>
            </header>
            <main>
                <section className="site-hero landing-width">
                    <div className="site-hero-copy">
                        <p className="site-eyebrow"><span /> THE RESUME BUILDER</p>
                        <h1>Put your best<br className="hero-break" /> work <em>on paper.</em></h1>
                        <p className="site-intro">Create a clear, professional resume with guided sections, flexible templates, and a preview that updates as you write.</p>
                        <div className="site-actions">
                            <Link className="site-button site-button-primary" to="/login" state={{ from: '/builder/new' }}>Build my resume <ArrowRight size={18} /></Link>
                            <a className="site-button site-button-outline" href="#sample">See an example <ArrowDown size={16} /></a>
                        </div>
                        <p className="site-note"><Check size={16} /> Sign in to create and save your resume</p>
                    </div>
                    <SampleResume />
                </section>
                <section className="site-features" id="features">
                    <div className="landing-width">
                        <h2>From first draft to ready to send.</h2>
                        <div className="site-feature-grid">
                            {features.map(({ icon: Icon, title, copy }) => (
                                <article key={title}>
                                    <span className="site-feature-icon"><Icon size={21} /></span>
                                    <h3>{title}</h3>
                                    <p>{copy}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            </main>
            <footer className="site-footer landing-width">
                <Link className="site-brand" to="/"><span className="site-mark"><FileText size={17} /></span> ELITE<span>cv</span></Link>
                <Link className="site-nav-link" to="/register">Create an account <ArrowRight size={15} /></Link>
            </footer>
        </div>
    );
}
