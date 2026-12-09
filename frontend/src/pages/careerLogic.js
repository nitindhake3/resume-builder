export const tools = {
    twin: 'Career twin',
    truth: 'Claim review',
    gap: 'Career gaps',
    interview: 'Interview practice',
    versions: 'Resume versions',
    projects: 'Project analysis',
    heat: 'Relevance heatmap',
    proof: 'Skill evidence',
    applications: 'Applications',
    future: 'Career simulator',
};

const catalog = {
    Technical: [
        'JavaScript',
        'TypeScript',
        'React',
        'Vue',
        'Angular',
        'Node.js',
        'Python',
        'Java',
        'C#',
        'C++',
        'SQL',
        'PostgreSQL',
        'MongoDB',
        'Docker',
        'Kubernetes',
        'AWS',
        'Azure',
        'Git',
        'HTML',
        'CSS',
        'REST',
        'GraphQL',
        'Excel',
        'Power BI',
        'Tableau',
        'Figma',
        'UX',
        'Research',
        'Statistics',
        'Machine learning',
        'Testing',
        'CI/CD',
        'Linux',
        'Go',
        'Rust',
        'Swift',
        'Accessibility',
    ],
    Interpersonal: [
        'Communication',
        'Leadership',
        'Collaboration',
        'Problem solving',
        'Teamwork',
        'Mentoring',
        'Presentation',
        'Stakeholder management',
        'Negotiation',
        'Project management',
    ],
};
export const roles = {
    'Frontend developer': [
        'JavaScript',
        'React',
        'HTML',
        'CSS',
        'Accessibility',
        'Testing',
        'Collaboration',
    ],
    'Data analyst': ['SQL', 'Excel', 'Statistics', 'Tableau', 'Communication'],
    'Backend developer': [
        'SQL',
        'REST',
        'Git',
        'Testing',
        'Docker',
        'Problem solving',
    ],
    'Product designer': [
        'Figma',
        'UX',
        'Research',
        'Accessibility',
        'Presentation',
    ],
    'Project manager': [
        'Project management',
        'Stakeholder management',
        'Leadership',
        'Negotiation',
    ],
};
const normalize = (text) =>
    String(text || '')
        .toLowerCase()
        .replace(/[-‐–]/g, ' ')
        .replace(/node\.js/g, 'nodejs');
export function mentions(text, skill) {
    const query = normalize(skill)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (
        Boolean(query) &&
        new RegExp('(^|[^a-z0-9])' + query + '(?=$|[^a-z0-9])').test(
            normalize(text),
        )
    );
}
export function sections(p) {
    return [
        { label: 'Summary', text: p.summary },
        { label: 'Skills', text: (p.skills || []).join(', ') },
        ...(p.experience || []).map((e) => ({
            label: e.position || e.company || 'Experience',
            text: [e.position, e.company, e.description]
                .filter(Boolean)
                .join(' · '),
        })),
        ...(p.projects || []).map((e) => ({
            label: e.title || 'Project',
            text: [e.title, e.description, ...(e.technologies || [])]
                .filter(Boolean)
                .join(' · '),
        })),
        ...(p.education || []).map((e) => ({
            label: 'Education',
            text: [e.degree, e.field, e.institution]
                .filter(Boolean)
                .join(' · '),
        })),
        ...(p.certifications || []).map((text) => ({
            label: 'Certification',
            text,
        })),
    ].filter((s) => s.text);
}
export function support(profile, proofs, skill) {
    const direct = proofs.filter((e) => mentions(e.skill, skill));
    const sources = sections({ ...profile, summary: '', skills: [] }).filter(
        (s) => mentions(s.text, skill),
    );
    return {
        skill,
        direct,
        sources,
        status: direct.length
            ? 'Evidence provided'
            : sources.length
              ? 'Partially supported'
              : 'Unsupported',
    };
}
export function matchSkills(profile, proofs, job, extra = '', defaults = []) {
    const candidates = [
        ...Object.values(catalog).flat(),
        ...(profile.skills || []),
    ];
    const targets = [
        ...new Set([
            ...candidates.filter((s) => mentions(job, s)),
            ...extra
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            ...defaults,
        ]),
    ];
    return targets
        .map((skill) => {
            const proof = support(profile, proofs, skill);
            const status =
                proof.direct.length || proof.sources.length
                    ? 'Existing'
                    : mentions((profile.skills || []).join(', '), skill)
                      ? 'Partial'
                      : 'Missing';
            return {
                ...proof,
                status,
                category: catalog.Interpersonal.includes(skill)
                    ? 'Interpersonal'
                    : 'Technical / role-specific',
            };
        })
        .sort(
            (a, b) =>
                ['Missing', 'Partial', 'Existing'].indexOf(a.status) -
                ['Missing', 'Partial', 'Existing'].indexOf(b.status),
        );
}
export function review(profile, proofs) {
    const findings = [];
    for (const s of sections(profile)) {
        const sentences = s.text.split(/(?<=[.!?])\s+|\n/).filter(Boolean);
        for (const claim of sentences) {
            if (
                /\b(expert|mastered|world.class|guru|fluent|best ever|100%)\b/i.test(
                    claim,
                )
            )
                findings.push({
                    claim,
                    issue: 'Proficiency needs context',
                    next: 'Describe one task you performed independently, its scope, and how the result was checked.',
                });
            if (
                /\b(helped|responsible for|various|worked on|assisted)\b/i.test(
                    claim,
                )
            )
                findings.push({
                    claim,
                    issue: 'Contribution is unclear',
                    next: 'Use “I [specific action] on [deliverable]”. Include only work you personally completed.',
                });
            if (
                /\d+(\.\d+)?\s*(%|percent|times faster|users|hours)/i.test(
                    claim,
                )
            )
                findings.push({
                    claim,
                    issue: 'Check the measurement',
                    next: 'Include the baseline, time period, and measurement source, or keep the description qualitative.',
                });
        }
    }
    for (const skill of profile.skills || [])
        if (support(profile, proofs, skill).status === 'Unsupported')
            findings.push({
                claim: skill,
                issue: 'No matching project, role, certificate, or evidence',
                next: 'Attach an example, describe where you used this skill, or omit it for this application.',
            });
    return findings;
}
export function tailor(profile, matches, title) {
    const score = (text) =>
        matches.filter((m) => mentions(text, m.skill)).length;
    const rank = (list, asText) =>
        (list || [])
            .slice()
            .sort((a, b) => score(asText(b)) - score(asText(a)));
    return {
        ...profile,
        title,
        skills: rank(profile.skills, String),
        experience: rank(profile.experience, (e) =>
            [e.position, e.description].join(' '),
        ),
        projects: rank(profile.projects, (e) =>
            [e.title, e.description, ...(e.technologies || [])].join(' '),
        ),
    };
}
export function inspectFiles(files) {
    const languages = {
        js: 'JavaScript',
        jsx: 'React',
        tsx: 'React',
        ts: 'TypeScript',
        py: 'Python',
        java: 'Java',
        go: 'Go',
        rs: 'Rust',
        css: 'CSS',
        html: 'HTML',
        sql: 'SQL',
        cs: 'C#',
        cpp: 'C++',
    };
    const technologies = new Set(),
        findings = [];
    for (const { name, text } of files) {
        const lang = languages[name.split('.').pop()];
        if (lang) technologies.add(lang);
        if (/package\.json$/.test(name)) {
            try {
                const manifest = JSON.parse(text);
                Object.keys({
                    ...manifest.dependencies,
                    ...manifest.devDependencies,
                })
                    .slice(0, 25)
                    .forEach((k) => technologies.add(k));
            } catch {}
        }
        if (name === 'Repository layout') {
            const dirs = [
                ...new Set(
                    text
                        .split(/\r?\n/)
                        .filter((p) => p.includes('/'))
                        .map((p) => p.split('/')[0]),
                ),
            ].slice(0, 8);
            if (dirs.length)
                findings.push(
                    'Repository directories: ' + dirs.join(', ') + '.',
                );
        }
        if (/requirements\.txt|pyproject\.toml/i.test(name)) {
            for (const lib of [
                'django',
                'flask',
                'fastapi',
                'numpy',
                'pandas',
                'torch',
                'pytest',
            ])
                if (mentions(text, lib)) technologies.add(lib);
        }
        if (/Dockerfile$/.test(name)) technologies.add('Docker');
        if (/readme/i.test(name)) {
            const line = text
                .split(/\r?\n/)
                .find((l) => l.trim().length > 25 && !/^[#!<[|]/.test(l));
            if (line) findings.push(line.slice(0, 350));
        }
        if (/\b(express\(|FastAPI\(|Flask\()/.test(text))
            findings.push('HTTP application entry point in ' + name);
        if (/\b(describe|it|test)\(|def test_/.test(text))
            findings.push('Test definitions in ' + name);
    }
    return {
        technologies: [...technologies],
        findings: [...new Set(findings)],
    };
}
