import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import {
    tools,
    roles,
    mentions,
    sections,
    support,
    matchSkills,
    review,
    tailor,
    inspectFiles,
} from './careerLogic';
import './Career.css';

import { Fingerprint, ShieldCheck, Route, Mic, Files, Code2, ScanLine, Award, Briefcase, Compass } from 'lucide-react';

const toolStyles = {
    twin: [Fingerprint, 'Profile', '#345f54', '#e0f0e9'],
    truth: [ShieldCheck, 'Profile', '#345f54', '#e0f0e9'],
    proof: [Award, 'Profile', '#345f54', '#e0f0e9'],
    projects: [Code2, 'Profile', '#345f54', '#e0f0e9'],
    gap: [Route, 'Planning', '#5b507d', '#ede8f8'],
    future: [Compass, 'Planning', '#5b507d', '#ede8f8'],
    interview: [Mic, 'Applications', '#894e33', '#f9eadf'],
    versions: [Files, 'Applications', '#894e33', '#f9eadf'],
    heat: [ScanLine, 'Applications', '#894e33', '#f9eadf'],
    applications: [Briefcase, 'Applications', '#894e33', '#f9eadf'],
};
const stages = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];
const defaults = {
    profile: null,
    role: '',
    job: '',
    extra: '',
    proofs: [],
    versions: [],
    apps: [],
    history: [],
    done: {},
    sessions: [],
    projects: [],
};
const uid = () => crypto.randomUUID();
const today = () => new Date().toLocaleDateString('en-CA');
function read(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}
function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
}
const esc = (s) =>
    String(s || '').replace(
        /[&<>"']/g,
        (c) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[c],
    );
const safeLink = (url) => /^https?:\/\//i.test(url || '');
const field = (form, name) => String(form.get(name) || '').trim();
function Resource({ skill }) {
    return (
        <a
            href={
                'https://www.coursera.org/search?query=' +
                encodeURIComponent(skill)
            }
            target="_blank"
            rel="noreferrer"
        >
            Find courses in {skill}
        </a>
    );
}
function opportunity(role) {
    return (
        'https://www.linkedin.com/jobs/search/?keywords=' +
        encodeURIComponent(role)
    );
}

function CareerWorkspace({ user }) {
    const location = useLocation();
    const key = 'elitecv.career.' + (user?._id || 'guest');
    const masterKey = key + '.version.master';
    const [data, setData] = useState(() => {
        const saved = read(key, {});
        const master = read(masterKey, saved.profile);
        const history = [...(saved.history || [])];
        if (
            master &&
            saved.profile &&
            JSON.stringify(master) !== JSON.stringify(saved.profile)
        ) {
            const added = (master.skills || []).filter(
                (skill) => !(saved.profile.skills || []).includes(skill),
            );
            history.unshift({
                id: uid(),
                date: today(),
                label: added.length
                    ? 'Added skills: ' + added.join(', ')
                    : 'Updated master profile',
            });
        }
        return {
            ...defaults,
            ...saved,
            history,
            profile:
                master ||
                location.state?.profile ||
                (!user && read('elitecv.localDraft', null)) ||
                null,
        };
    });
    useEffect(() => {
        if (data.profile) {
            try {
                localStorage.setItem(masterKey, JSON.stringify(data.profile));
            } catch {
                setNotice('Could not save the master profile on this device.');
            }
        }
    }, [data.profile, masterKey]);
    const [tab, setTab] = useState('twin'),
        [notice, setNotice] = useState(''),
        [busy, setBusy] = useState(false);
    const [sources, setSources] = useState([]),
        [session, setSession] = useState(() => read(key + '.interview', null)),
        [answer, setAnswer] = useState(() => read(key + '.answer', ''));
    const [ai, setAI] = useState({}),
        [aiBusy, setAIBusy] = useState(false);
    const [targetOpen, setTargetOpen] = useState(false);
    useEffect(() => {
        try {
            localStorage.setItem(key + '.interview', JSON.stringify(session));
            localStorage.setItem(key + '.answer', JSON.stringify(answer));
        } catch {
            setNotice('Could not save this practice session on this device.');
        }
    }, [key, session, answer]);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    useEffect(() => {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch {
            setNotice(
                'Browser storage is full. Download your evidence or reduce attachment sizes before leaving.',
            );
        }
    }, [data, key]);
    useEffect(() => {
        if (user)
            API.get('/api/resume')
                .then((r) => setSources(r.data))
                .catch(() => setNotice('Could not load account resumes.'));
    }, [user]);
    const patch = (changes) => setData((d) => ({ ...d, ...changes }));
    const log = (label, changes) =>
        setData((d) => ({
            ...d,
            ...changes,
            history: [{ id: uid(), date: today(), label }, ...d.history],
        }));
    const profile =
        data.profile || (!user && read('elitecv.localDraft', null)) || {};
    const matches = matchSkills(profile, data.proofs, data.job, data.extra);
    const gaps = matches.filter((m) => m.status !== 'Existing');
    const suggested = Object.entries(roles)
        .map(([name, skills]) => ({
            name,
            skills,
            score: skills.filter((s) =>
                mentions(
                    sections(profile)
                        .map((x) => x.text)
                        .join(' '),
                    s,
                ),
            ).length,
        }))
        .sort((a, b) => b.score - a.score);
    const role =
        data.role ||
        suggested.find((r) => r.score)?.name ||
        'Frontend developer';
    const future = matchSkills(
        profile,
        data.proofs,
        data.job,
        data.extra,
        roles[role] || [],
    );
    const allSkills = [
        ...new Set([
            ...(profile.skills || []),
            ...data.proofs.map((p) => p.skill),
        ]),
    ];
    const project = profile.projects?.[0]?.title || 'a project you worked on';
    const selectTab = (t) => {
        setTab(t);
        setNotice('');
    };
    const title = tools[tab];
    const [ActiveIcon, group, accent, tint] = toolStyles[tab];
    const editorPath = user ? '/dashboard' : '/studio';
    const loadMaster = (p) => {
        if (!p) return;
        log('Updated master profile from ' + (p.title || 'resume'), {
            profile: p,
        });
        setNotice('Master profile updated.');
    };
    const makeVersion = (e) => {
        e.preventDefault();
        const name = field(new FormData(e.currentTarget), 'title');
        if (!sections(profile).length)
            return setNotice('Choose or complete a master profile first.');
        const id = uid(),
            storage = key + '.version.' + id;
        const resume = tailor(profile, matches, name);
        delete resume._id;
        delete resume.user;
        try {
            localStorage.setItem(storage, JSON.stringify(resume));
        } catch {
            return setNotice('Could not save this version in browser storage.');
        }
        log('Created ' + name, {
            versions: [{ id, name, date: today() }, ...data.versions],
        });
        e.currentTarget.reset();
    };
    async function addProof(e) {
        e.preventDefault();
        const node = e.currentTarget,
            form = new FormData(node),
            file = form.get('file');
        const url = field(form, 'url');
        if (url && !safeLink(url))
            return setNotice('Enter an HTTP or HTTPS evidence link.');
        if (!url && !file?.size)
            return setNotice('Attach a file or enter an evidence link.');
        if (file?.size > 350000)
            return setNotice('Choose an attachment under 350 KB.');
        setBusy(true);
        try {
            const attachment = file?.size
                ? await new Promise((resolve, reject) => {
                      const r = new FileReader();
                      r.onload = () => resolve(r.result);
                      r.onerror = reject;
                      r.readAsDataURL(file);
                  })
                : '';
            const proof = {
                id: uid(),
                skill: field(form, 'skill'),
                label: field(form, 'label'),
                url,
                attachment,
                fileName: file?.name,
            };
            if (JSON.stringify([...data.proofs, proof]).length > 1800000)
                throw Error(
                    'Evidence storage is full. Use a link for this item.',
                );
            setData((d) => ({
                ...d,
                proofs: [...d.proofs, proof],
                history: [
                    {
                        id: uid(),
                        date: today(),
                        label: 'Added evidence for ' + proof.skill,
                    },
                    ...d.history,
                ],
            }));
            node.reset();
            setNotice('Evidence added.');
        } catch (err) {
            setNotice(err.message || 'Could not read the attachment.');
        } finally {
            setBusy(false);
        }
    }
    function share() {
        const blocks = allSkills
            .map((skill) => {
                const p = support(profile, data.proofs, skill);
                return (
                    '<section><h2>' +
                    esc(skill) +
                    '</h2><p>' +
                    esc(p.status) +
                    '</p>' +
                    p.sources
                        .map(
                            (s) =>
                                '<p>' +
                                esc(s.label) +
                                ' · ' +
                                esc(s.text) +
                                '</p>',
                        )
                        .join('') +
                    p.direct
                        .map(
                            (e) =>
                                '<p>' +
                                esc(e.label) +
                                ' ' +
                                (safeLink(e.url)
                                    ? '<a href="' +
                                      esc(e.url) +
                                      '">View source</a>'
                                    : '') +
                                ' ' +
                                (e.attachment
                                    ? '<a download="' +
                                      esc(e.fileName) +
                                      '" href="data:application/octet-stream;base64,' +
                                      esc(e.attachment.split(',')[1]) +
                                      '">Download attachment</a>'
                                    : '') +
                                '</p>',
                        )
                        .join('') +
                    '</section>'
                );
            })
            .join('');
        download(
            'skill-profile.html',
            '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Skill evidence</title><style>body{font:16px/1.6 system-ui;max-width:720px;margin:3rem auto;padding:0 1rem;color:#203b30}section{border-top:1px solid #ccc}a{color:#245a41}</style><h1>' +
                esc(profile.name || 'Professional') +
                ' · Skill evidence</h1>' +
                blocks,
            'text/html',
        );
    }
    async function analyze(e) {
        e.preventDefault();
        const form = new FormData(e.currentTarget),
            repo = field(form, 'repo'),
            author = field(form, 'author');
        const files = form.getAll('files').filter((f) => f.size);
        setBusy(true);
        setNotice('');
        try {
            if (files.length > 25 || files.some((f) => f.size > 500000))
                throw Error('Use up to 25 text files under 500 KB each.');
            const inputs = await Promise.all(
                files.map(async (f) => ({
                    name: f.name,
                    text: await f.text(),
                })),
            );
            let name = field(form, 'name'),
                url = '',
                languages = [],
                commits = [];
            if (repo) {
                const match = repo.match(
                    /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/?$/,
                );
                if (!match)
                    throw Error(
                        'Use a public github.com/owner/repository URL.',
                    );
                const base =
                    'https://api.github.com/repos/' + match[1] + '/' + match[2];
                const get = async (path) => {
                    const r = await fetch(base + path);
                    if (!r.ok)
                        throw Error(
                            'GitHub request failed (' +
                                r.status +
                                '). Try a public repository or upload files.',
                        );
                    return r.json();
                };
                const [meta, langs] = await Promise.all([
                    get(''),
                    get('/languages'),
                ]);
                url = meta.html_url;
                name = name || meta.name;
                languages = Object.keys(langs);
                const treeResponse = await fetch(
                    base +
                        '/git/trees/' +
                        encodeURIComponent(meta.default_branch) +
                        '?recursive=1',
                );
                if (treeResponse.ok) {
                    const tree = await treeResponse.json();
                    const paths = (tree.tree || [])
                        .filter((n) => n.type === 'blob')
                        .map((n) => n.path);
                    for (const path of paths
                        .filter((p) =>
                            /(^|\/)(package\.json|requirements\.txt|pyproject\.toml|Dockerfile)$/.test(
                                p,
                            ),
                        )
                        .slice(0, 4)) {
                        const response = await fetch(
                            base +
                                '/contents/' +
                                path
                                    .split('/')
                                    .map(encodeURIComponent)
                                    .join('/'),
                            {
                                headers: {
                                    Accept: 'application/vnd.github.raw+json',
                                },
                            },
                        );
                        if (response.ok)
                            inputs.push({
                                name: path,
                                text: (await response.text()).slice(0, 24000),
                            });
                    }
                    inputs.push({
                        name: 'Repository layout',
                        text: paths.slice(0, 150).join('\n'),
                    });
                }
                const docs = await fetch(base + '/readme', {
                    headers: { Accept: 'application/vnd.github.raw+json' },
                });
                if (docs.ok)
                    inputs.push({
                        name: 'README',
                        text: (await docs.text()).slice(0, 16000),
                    });
                if (meta.description)
                    inputs.push({
                        name: 'README description',
                        text: meta.description,
                    });
                if (author)
                    commits = (
                        await get(
                            '/commits?per_page=5&author=' +
                                encodeURIComponent(author),
                        )
                    ).map((c) => ({
                        title: c.commit.message.split('\n')[0],
                        url: c.html_url,
                        author,
                    }));
            }
            if (!inputs.length && !repo)
                throw Error('Add a repository or project files.');
            const result = inspectFiles(inputs),
                technologies = [
                    ...new Set([...languages, ...result.technologies]),
                ];
            name = name || files[0]?.name || 'Project';
            const description = [
                result.findings.find(
                    (f) => !f.startsWith('Repository directories:'),
                ) || result.findings[0],
                technologies.length
                    ? 'Technology stack: ' +
                      technologies.slice(0, 8).join(', ') +
                      '.'
                    : '',
            ]
                .filter(Boolean)
                .join(' ');
            const report = {
                id: uid(),
                name,
                url,
                technologies,
                findings: result.findings,
                description,
                commits,
                files: inputs.map((f) => f.name),
                question:
                    'In ' +
                    name +
                    ', how does ' +
                    (technologies[0] || 'the main component') +
                    ' interact with the rest of the system, and how did you test that boundary?',
            };
            setData((d) => ({ ...d, projects: [report, ...d.projects] }));
            setNotice('Project evidence analyzed.');
        } catch (err) {
            setNotice(err.message);
        } finally {
            setBusy(false);
        }
    }
    function startInterview(mode, useAI = false) {
        const skill =
            matches[0]?.skill || profile.skills?.[0] || 'your core skill';
        const question =
            mode === 'Technical'
                ? 'Explain a design decision in ' +
                  project +
                  ' involving ' +
                  skill +
                  '. What would change at higher scale?'
                : 'Which experience best prepares you for ' +
                  role +
                  ', and what was your own contribution?';
        setSession({ mode, role, skill, useAI, turns: [], question });
        setAnswer('');
    }
    async function reply(e) {
        e.preventDefault();
        if (!answer.trim()) return;
        const specific = /\d|measured|tested|observed|validated/i.test(answer);
        const technical =
            mentions(answer, session.skill) ||
            /trade.off|complexity|latency|test|constraint|design/i.test(answer);
        const clear = answer.trim().split(/\s+/).length >= 20;
        const feedback = [
            specific
                ? 'Includes a result or validation signal.'
                : 'Describe how you checked the result.',
            technical
                ? 'Mentions a technical concept.'
                : 'Explain the reasoning behind one implementation choice.',
            clear
                ? 'Contains detail for follow-up.'
                : 'Expand the context, your action, and the outcome.',
        ];
        const turns = [
            ...session.turns,
            { question: session.question, answer: answer.trim(), feedback },
        ];
        setAnswer('');
        if (turns.length === 4) {
            log('Completed ' + session.mode.toLowerCase() + ' interview', {
                sessions: [
                    { ...session, id: uid(), date: today(), turns },
                    ...data.sessions,
                ],
            });
            setSession(null);
            return;
        }
        const quote = answer.trim().split(/\s+/).slice(0, 12).join(' ');
        const follow = !specific
            ? 'What evidence would support that outcome?'
            : !technical
              ? 'Which alternatives did you consider and why?'
              : turns.length === 3
                ? 'What would you improve on a second attempt?'
                : 'What was the most important trade-off and how did you validate it?';
        let question = 'You mentioned “' + quote + '”. ' + follow;
        if (user && session.useAI) {
            setBusy(true);
            try {
                const context = JSON.stringify({
                    mode: session.mode,
                    role,
                    job: data.job,
                    skill: session.skill,
                    project,
                    turns,
                }).slice(-24000);
                const r = await API.post('/api/resume/career-coach', {
                    tool: 'followup',
                    context,
                });
                question = r.data.feedback;
            } catch {
                setNotice(
                    'AI follow-up unavailable. Continuing with a local practice question.',
                );
            } finally {
                setBusy(false);
            }
        }
        setSession({ ...session, turns, question });
    }
    function addApp(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const app = {
            id: uid(),
            company: field(f, 'company'),
            role: field(f, 'role'),
            date: field(f, 'date'),
            job: field(f, 'job'),
            status: 'Applied',
        };
        log('Applied to ' + app.company, { apps: [app, ...data.apps] });
        e.currentTarget.reset();
    }
    const roadmap = (items, periods, scope) => {
        const targets = items.filter((m) => m.status !== 'Existing');
        return periods.map((period, i) => {
            const skill =
                targets[i % Math.max(1, targets.length)]?.skill ||
                items[0]?.skill ||
                role;
            const task = [
                `Study ${skill} fundamentals and complete a guided exercise.`,
                `Build a small ${role} project demonstrating ${skill}; document the design and tests.`,
                `Publish a case study explaining your ${skill} decisions and request feedback.`,
            ][i];
            const id = JSON.stringify([scope, role, period, task]);
            return (
                <article key={period}>
                    <h3>{period}</h3>
                    <label>
                        <input
                            type="checkbox"
                            checked={!!data.done[id]}
                            onChange={(e) =>
                                patch({
                                    done: {
                                        ...data.done,
                                        [id]: e.target.checked,
                                    },
                                })
                            }
                        />{' '}
                        {task}
                    </label>
                    <p>
                        <Resource skill={skill} />
                    </p>
                    {i === 2 && (
                        <p>
                            Certification option: review assessed courses in{' '}
                            {skill} and compare their requirements with your
                            target role.
                        </p>
                    )}
                </article>
            );
        });
    };
    async function askAI() {
        const current = tab;
        setAIBusy(true);
        setNotice('');
        try {
            const compact = {
                skills: profile.skills,
                sections: sections(profile),
                role,
                job: data.job,
                analysis:
                    current === 'interview'
                        ? data.sessions[0]?.turns
                        : current === 'projects'
                          ? data.projects[0]
                          : current === 'applications'
                            ? data.apps.map((a) => ({
                                  role: a.role,
                                  status: a.status,
                              }))
                            : matches.map(({ skill, status }) => ({
                                  skill,
                                  status,
                              })),
            };
            const r = await API.post('/api/resume/career-coach', {
                tool: current,
                context: JSON.stringify(compact).slice(0, 24000),
            });
            if (mounted.current)
                setAI((a) => ({ ...a, [current]: r.data.feedback }));
        } catch (err) {
            setNotice(
                err.response?.data?.message || 'AI feedback is unavailable.',
            );
        } finally {
            setAIBusy(false);
        }
    }
    return (
        <div className="career">
            <header>
                <Link to="/">ELITEcv</Link>
                <Link to={editorPath}>
                    {user ? 'Resume dashboard' : 'Resume editor'} ↗
                </Link>
            </header>
            <main>
                <div className="career-heading">
                    <div>
                        <h1>Career workspace</h1>
                        <p>
                            {profile.name || 'Your professional profile'} ·
                            Saved in this browser
                        </p>
                    </div>
                    <button onClick={() => setTargetOpen(!targetOpen)}>
                        {targetOpen
                            ? 'Close target settings'
                            : data.role || 'Set a target role'}
                    </button>
                </div>
                {targetOpen && (
                    <section className="career-target">
                        <label>
                            Target role
                            <input
                                list="career-roles"
                                value={data.role}
                                onChange={(e) =>
                                    patch({ role: e.target.value })
                                }
                            />
                        </label>
                        <datalist id="career-roles">
                            {Object.keys(roles).map((r) => (
                                <option key={r}>{r}</option>
                            ))}
                        </datalist>
                        <label>
                            Job description
                            <textarea
                                value={data.job}
                                onChange={(e) => patch({ job: e.target.value })}
                            />
                        </label>
                        <label>
                            Additional requirements, comma separated
                            <input
                                value={data.extra}
                                onChange={(e) =>
                                    patch({ extra: e.target.value })
                                }
                            />
                        </label>
                    </section>
                )}
                <div className="career-layout">
                    <nav aria-label="Career tools">
                        {['Profile','Planning','Applications'].map(category => (
                            <div className="career-tool-group" key={category}>
                                <h3>{category}</h3>
                                {Object.entries(toolStyles).filter(([, style]) => style[1] === category).map(([id, [Icon,,color,bg]]) => (
                                    <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => selectTab(id)}>
                                        <span style={{color,background:bg}}><Icon size={17} aria-hidden="true" /></span>{tools[id]}
                                    </button>
                                ))}
                            </div>
                        ))}
                        <label className="career-mobile-picker">Career tool
                            <select value={tab} onChange={e=>selectTab(e.target.value)}>
                                {Object.entries(tools).map(([id,label])=><option value={id} key={id}>{label}</option>)}
                            </select>
                        </label>
                    </nav>
                    <section className="career-panel" style={{'--tool-accent':accent,'--tool-tint':tint}}>
                        <div className="career-tool-heading"><span><ActiveIcon size={30} aria-hidden="true"/></span><div><small>{group}</small><h2>{title}</h2></div></div>
                        {notice && (
                            <p role="status" className="career-notice">
                                {notice}
                            </p>
                        )}
                        {tab === 'twin' && (
                            <>
                                <p>
                                    Use a resume as your master profile.
                                    Role-specific versions keep their own edits.
                                </p>
                                {user ? (
                                    <label>
                                        Choose a master resume
                                        <select
                                            value=""
                                            onChange={(e) =>
                                                loadMaster(
                                                    sources.find(
                                                        (s) =>
                                                            s._id ===
                                                            e.target.value,
                                                    ),
                                                )
                                            }
                                        >
                                            <option value="">
                                                Select resume
                                            </option>
                                            {sources.map((s) => (
                                                <option
                                                    key={s._id}
                                                    value={s._id}
                                                >
                                                    {s.title}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                ) : (
                                    <button
                                        onClick={() => {
                                            const p = read(
                                                'elitecv.localDraft',
                                                null,
                                            );
                                            if (p) loadMaster(p);
                                            else
                                                setNotice(
                                                    'Create a draft in the resume editor first.',
                                                );
                                        }}
                                    >
                                        Refresh from editor draft
                                    </button>
                                )}
                                <p>
                                    <Link to="/career/version/master">
                                        Edit master profile ↗
                                    </Link>
                                </p>
                                {location.state?.profile && (
                                    <button
                                        onClick={() =>
                                            loadMaster(location.state.profile)
                                        }
                                    >
                                        Use the resume I just edited as master
                                    </button>
                                )}
                                <div className="career-stats">
                                    {[
                                        'skills',
                                        'projects',
                                        'experience',
                                        'certifications',
                                    ].map((k) => (
                                        <article key={k}>
                                            <strong>
                                                {profile[k]?.length || 0}
                                            </strong>
                                            {k}
                                        </article>
                                    ))}
                                </div>
                                <h3>Role directions</h3>
                                {!suggested.some((r) => r.score) && (
                                    <p>
                                        Add skills or project descriptions to
                                        see related roles.
                                    </p>
                                )}
                                {suggested
                                    .filter((r) => r.score)
                                    .slice(0, 3)
                                    .map((r) => (
                                        <article key={r.name}>
                                            <a
                                                href={opportunity(r.name)}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                {r.name} opportunities ↗
                                            </a>
                                            <p>
                                                {r.score} related skills
                                                mentioned. Explore{' '}
                                                {r.skills.find(
                                                    (s) =>
                                                        !mentions(
                                                            sections(profile)
                                                                .map(
                                                                    (x) =>
                                                                        x.text,
                                                                )
                                                                .join(' '),
                                                            s,
                                                        ),
                                                ) || r.skills[0]}{' '}
                                                in a portfolio project.
                                            </p>
                                        </article>
                                    ))}
                                <h3>Profile details</h3>
                                {sections(profile)
                                    .filter((s) => s.label !== 'Skills')
                                    .map((s, i) => (
                                        <details key={i}>
                                            <summary>{s.label}</summary>
                                            <p>{s.text}</p>
                                        </details>
                                    ))}
                                <h3>Development history</h3>
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        log(
                                            field(
                                                new FormData(e.currentTarget),
                                                'event',
                                            ),
                                            {},
                                        );
                                        e.currentTarget.reset();
                                    }}
                                >
                                    <label>
                                        Achievement, internship, or milestone
                                        <input name="event" required />
                                    </label>
                                    <button>Add to timeline</button>
                                </form>
                                {data.history.map((h) => (
                                    <p key={h.id}>
                                        {h.date} · {h.label}
                                    </p>
                                ))}
                            </>
                        )}
                        {tab === 'truth' && (
                            <>
                                <p>
                                    These prompts flag wording that needs
                                    context. They do not establish whether a
                                    claim is true.
                                </p>
                                {review(profile, data.proofs).length ? (
                                    review(profile, data.proofs).map((f, i) => (
                                        <article key={i}>
                                            <strong>{f.issue}</strong>
                                            <blockquote>{f.claim}</blockquote>
                                            <p>{f.next}</p>
                                        </article>
                                    ))
                                ) : (
                                    <p>
                                        {sections(profile).length
                                            ? 'No wording flags found by the local checks.'
                                            : 'Add a master profile to review its claims.'}
                                    </p>
                                )}
                            </>
                        )}
                        {['gap', 'heat'].includes(tab) && (
                            <>
                                <p>
                                    Compare your profile with the target job
                                    description and any additional requirements.
                                </p>
                                <button onClick={() => setTargetOpen(true)}>
                                    Edit target requirements
                                </button>
                                {!matches.length && (
                                    <p>
                                        Add a job description or enter specific
                                        requirements to start.
                                    </p>
                                )}
                                {matches.length > 0 && (
                                    <>
                                        {matches.map((m) => (
                                            <div
                                                className="career-match"
                                                key={m.skill}
                                            >
                                                <strong>{m.skill}</strong>
                                                <span>{m.category}</span>
                                                <b data-status={m.status}>
                                                    {m.status}
                                                </b>
                                            </div>
                                        ))}
                                        {tab === 'gap' ? (
                                            <>
                                                <h3>Learning priorities</h3>
                                                <p>
                                                    {gaps
                                                        .map((g) => g.skill)
                                                        .join(' → ') ||
                                                        'Practice applying your existing skills in the target role.'}
                                                </p>
                                                {roadmap(
                                                    matches,
                                                    [
                                                        '30 days',
                                                        '60 days',
                                                        '90 days',
                                                    ],
                                                    'gap',
                                                )}
                                            </>
                                        ) : (
                                            sections(profile).map((s, i) => {
                                                const hits = matches.filter(
                                                    (m) =>
                                                        mentions(
                                                            s.text,
                                                            m.skill,
                                                        ),
                                                );
                                                return (
                                                    <article
                                                        key={i}
                                                        className="heat-row"
                                                        data-hit={
                                                            hits.length > 0
                                                        }
                                                    >
                                                        <strong>
                                                            {s.label} ·{' '}
                                                            {hits.length
                                                                ? 'Relevant'
                                                                : 'Low keyword overlap'}
                                                        </strong>
                                                        <p>{s.text}</p>
                                                        <small>
                                                            {hits.length
                                                                ? hits
                                                                      .map(
                                                                          (m) =>
                                                                              m.skill,
                                                                      )
                                                                      .join(
                                                                          ', ',
                                                                      )
                                                                : 'Consider shortening this section for this role.'}
                                                        </small>
                                                        {(
                                                            profile.projects ||
                                                            []
                                                        ).some(
                                                            (p) =>
                                                                p.title ===
                                                                    s.label &&
                                                                (!p.description ||
                                                                    p
                                                                        .description
                                                                        .length <
                                                                        60),
                                                        ) && (
                                                            <p>
                                                                Explain the
                                                                project outcome
                                                                and your own
                                                                contribution.
                                                            </p>
                                                        )}
                                                    </article>
                                                );
                                            })
                                        )}
                                    </>
                                )}
                            </>
                        )}
                        {tab === 'interview' && (
                            <>
                                <p>
                                    Practice four questions based on your
                                    profile and target. Local feedback checks
                                    detail, reasoning language, and evidence.
                                    Signed-in AI coaching can review the
                                    completed transcript.
                                </p>
                                {!session ? (
                                    <div className="career-buttons">
                                        {['Recruiter', 'Technical'].map((m) => (
                                            <button
                                                key={m}
                                                onClick={() =>
                                                    startInterview(m)
                                                }
                                            >
                                                {m} interview
                                            </button>
                                        ))}
                                        {user &&
                                            ['Recruiter', 'Technical'].map(
                                                (m) => (
                                                    <button
                                                        key={m}
                                                        onClick={() =>
                                                            startInterview(
                                                                m,
                                                                true,
                                                            )
                                                        }
                                                    >
                                                        AI {m.toLowerCase()}{' '}
                                                        interview
                                                    </button>
                                                ),
                                            )}
                                    </div>
                                ) : (
                                    <form onSubmit={reply}>
                                        <b>
                                            {session.mode} · Question{' '}
                                            {session.turns.length + 1} of 4
                                        </b>
                                        <p>{session.question}</p>
                                        <label>
                                            Your answer
                                            <textarea
                                                required
                                                value={answer}
                                                onChange={(e) =>
                                                    setAnswer(e.target.value)
                                                }
                                            />
                                        </label>
                                        <button disabled={busy}>
                                            {session.turns.length === 3
                                                ? 'Finish and review'
                                                : 'Submit answer'}
                                        </button>
                                    </form>
                                )}
                                {data.sessions.map((s) => (
                                    <details key={s.id}>
                                        <summary>
                                            {s.mode} interview · {s.role} ·{' '}
                                            {s.date}
                                        </summary>
                                        {s.turns.map((t, i) => (
                                            <article key={i}>
                                                <strong>{t.question}</strong>
                                                <p>{t.answer}</p>
                                                <ul>
                                                    {t.feedback.map((f) => (
                                                        <li key={f}>{f}</li>
                                                    ))}
                                                </ul>
                                            </article>
                                        ))}
                                    </details>
                                ))}
                            </>
                        )}
                        {tab === 'versions' && (
                            <>
                                <p>
                                    Rank existing skills, projects, and
                                    experience against your target. Each version
                                    starts from the master and can be edited
                                    independently.
                                </p>
                                <form onSubmit={makeVersion}>
                                    <label>
                                        Version name
                                        <input
                                            name="title"
                                            required
                                            placeholder={role + ' resume'}
                                        />
                                    </label>
                                    <button>Create tailored version</button>
                                </form>
                                {data.versions.map((v) => (
                                    <article key={v.id}>
                                        <Link to={'/career/version/' + v.id}>
                                            {v.name}
                                            {v.archived ? ' (archived)' : ''} ↗
                                        </Link>
                                        <p>{v.date}</p>
                                        <button
                                            onClick={() => {
                                                const archived = !v.archived;
                                                patch({
                                                    versions: data.versions.map(
                                                        (item) =>
                                                            item.id === v.id
                                                                ? {
                                                                      ...item,
                                                                      archived,
                                                                  }
                                                                : item,
                                                    ),
                                                });
                                            }}
                                        >
                                            {v.archived
                                                ? 'Restore version'
                                                : 'Archive version'}
                                        </button>
                                    </article>
                                ))}
                            </>
                        )}
                        {tab === 'projects' && (
                            <>
                                <form onSubmit={analyze}>
                                    <label>
                                        Project name
                                        <input name="name" />
                                    </label>
                                    <label>
                                        Public GitHub repository
                                        <input
                                            type="url"
                                            name="repo"
                                            placeholder="https://github.com/owner/repository"
                                        />
                                    </label>
                                    <label>
                                        Contributor GitHub username (optional)
                                        <input name="author" />
                                    </label>
                                    <label>
                                        Project source files or README
                                        <input
                                            type="file"
                                            multiple
                                            name="files"
                                            accept=".md,.txt,.js,.jsx,.ts,.tsx,.json,.py,.java,.go,.rs,.sql,.css,.html,.cs,.cpp"
                                        />
                                    </label>
                                    <button disabled={busy}>
                                        Analyze project
                                    </button>
                                </form>
                                {data.projects.map((p) => (
                                    <article key={p.id}>
                                        <h3>{p.name}</h3>
                                        <p>{p.description}</p>
                                        <small>
                                            Sources:{' '}
                                            {p.files.join(', ') || p.url}
                                        </small>
                                        {p.findings.map((f) => (
                                            <p key={f}>{f}</p>
                                        ))}
                                        {p.commits.map((c) => (
                                            <p key={c.url}>
                                                <a href={c.url}>
                                                    {c.author} · {c.title}
                                                </a>
                                            </p>
                                        ))}
                                        {p.commits.length > 0 && (
                                            <p>
                                                Potential achievement to
                                                substantiate: document the
                                                before-and-after effect of “
                                                {p.commits[0].title}”.
                                                Authorship follows the supplied
                                                GitHub username.
                                            </p>
                                        )}
                                        <p>{p.question}</p>
                                        <button
                                            onClick={() => {
                                                log('Added project ' + p.name, {
                                                    profile: {
                                                        ...profile,
                                                        projects: [
                                                            ...(profile.projects ||
                                                                []),
                                                            {
                                                                title: p.name,
                                                                link: p.url,
                                                                description:
                                                                    p.description,
                                                                technologies:
                                                                    p.technologies,
                                                            },
                                                        ],
                                                    },
                                                });
                                                setNotice(
                                                    'Added to master profile.',
                                                );
                                            }}
                                        >
                                            Add description to master
                                        </button>
                                    </article>
                                ))}
                            </>
                        )}
                        {tab === 'proof' && (
                            <>
                                <form onSubmit={addProof}>
                                    <label>
                                        Skill
                                        <input
                                            name="skill"
                                            required
                                            list="proof-skills"
                                        />
                                    </label>
                                    <datalist id="proof-skills">
                                        {allSkills.map((s) => (
                                            <option key={s}>{s}</option>
                                        ))}
                                    </datalist>
                                    <label>
                                        Project, certificate, or evidence title
                                        <input name="label" required />
                                    </label>
                                    <label>
                                        Evidence URL
                                        <input name="url" type="url" />
                                    </label>
                                    <label>
                                        Supporting file (up to 350 KB)
                                        <input name="file" type="file" />
                                    </label>
                                    <button disabled={busy}>
                                        Add evidence
                                    </button>
                                </form>
                                {allSkills.map((skill) => {
                                    const p = support(
                                        profile,
                                        data.proofs,
                                        skill,
                                    );
                                    return (
                                        <article key={skill}>
                                            <strong>
                                                {skill} · {p.status}
                                            </strong>
                                            {p.sources.map((s, i) => (
                                                <p key={i}>{s.label}</p>
                                            ))}
                                            {p.direct.map((e) => (
                                                <p key={e.id}>
                                                    {e.url ? (
                                                        <a href={e.url}>
                                                            {e.label}
                                                        </a>
                                                    ) : (
                                                        e.label
                                                    )}{' '}
                                                    {e.fileName}
                                                </p>
                                            ))}
                                        </article>
                                    );
                                })}
                                <button
                                    disabled={!allSkills.length}
                                    onClick={share}
                                >
                                    Download shareable evidence profile
                                </button>
                                <small>
                                    The HTML file includes the listed evidence
                                    and attachments.
                                </small>
                            </>
                        )}
                        {tab === 'applications' && (
                            <>
                                <form onSubmit={addApp}>
                                    <label>
                                        Company
                                        <input name="company" required />
                                    </label>
                                    <label>
                                        Job role
                                        <input
                                            name="role"
                                            required
                                            defaultValue={data.role}
                                        />
                                    </label>
                                    <label>
                                        Application date
                                        <input
                                            name="date"
                                            type="date"
                                            defaultValue={today()}
                                            required
                                        />
                                    </label>
                                    <label>
                                        Job description
                                        <textarea
                                            name="job"
                                            defaultValue={data.job}
                                        />
                                    </label>
                                    <button>Add application</button>
                                </form>
                                <div className="career-stats">
                                    {stages.map((stage) => (
                                        <article key={stage}>
                                            <strong>
                                                {
                                                    data.apps.filter(
                                                        (a) =>
                                                            a.status === stage,
                                                    ).length
                                                }
                                            </strong>
                                            {stage}
                                        </article>
                                    ))}
                                </div>
                                {data.apps.length > 0 && (
                                    <p>
                                        {
                                            data.apps.filter((a) =>
                                                [
                                                    'Interview',
                                                    'Selected',
                                                ].includes(a.status),
                                            ).length
                                        }{' '}
                                        of {data.apps.length} applications are
                                        currently at interview or selected.{' '}
                                        {data.apps.some(
                                            (a) => a.status === 'Rejected',
                                        )
                                            ? 'Compare rejected roles with your gap report before tailoring your next resume.'
                                            : 'Review which roles progress as you update their statuses.'}
                                    </p>
                                )}
                                <a
                                    href={opportunity(role)}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Explore {role} openings ↗
                                </a>
                                {data.apps.map((a) => (
                                    <article key={a.id}>
                                        <strong>
                                            {a.role} · {a.company}
                                        </strong>
                                        <p>{a.date}</p>
                                        <details>
                                            <summary>Job description</summary>
                                            <p>
                                                {a.job ||
                                                    'No description saved.'}
                                            </p>
                                        </details>
                                        <label>
                                            Status
                                            <select
                                                value={a.status}
                                                onChange={(e) =>
                                                    patch({
                                                        apps: data.apps.map(
                                                            (x) =>
                                                                x.id === a.id
                                                                    ? {
                                                                          ...x,
                                                                          status: e
                                                                              .target
                                                                              .value,
                                                                      }
                                                                    : x,
                                                        ),
                                                    })
                                                }
                                            >
                                                {stages.map((s) => (
                                                    <option key={s}>{s}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <button
                                            onClick={() => {
                                                patch({
                                                    role: a.role,
                                                    job: a.job,
                                                });
                                                selectTab('gap');
                                            }}
                                        >
                                            Compare with profile
                                        </button>
                                    </article>
                                ))}
                            </>
                        )}
                        {tab === 'future' && (
                            <>
                                <p>
                                    Target career: <strong>{role}</strong>
                                </p>
                                <button onClick={() => setTargetOpen(true)}>
                                    Choose career
                                </button>
                                <p>
                                    Focus areas:{' '}
                                    {future
                                        .filter((s) => s.status !== 'Existing')
                                        .map((s) => s.skill)
                                        .join(', ') ||
                                        'Add target requirements to refine the plan.'}
                                </p>
                                {roadmap(
                                    future,
                                    ['3 months', '6 months', '12 months'],
                                    'future',
                                )}
                            </>
                        )}
                        {!user && (
                            <p>
                                <Link to="/login">Sign in for AI coaching</Link>
                            </p>
                        )}
                        {user && (
                            <aside className="career-ai">
                                <button disabled={aiBusy} onClick={askAI}>
                                    {aiBusy
                                        ? 'Reviewing…'
                                        : 'Get AI coaching for this tool'}
                                </button>
                                <small>
                                    Sends profile sections, target requirements,
                                    and relevant activity to the configured AI
                                    service.
                                </small>
                                {ai[tab] && <p>{ai[tab]}</p>}
                            </aside>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}
export default function Career() {
    const { user, loading } = useAuth();
    return loading ? null : (
        <CareerWorkspace key={user?._id || 'guest'} user={user} />
    );
}
