import {
    inspectFiles,
    matchSkills,
    mentions,
    review,
    support,
    tailor,
} from './careerLogic';

const profile = {
    skills: ['C++', 'React', 'SQL'],
    projects: [{ title: 'Charts', description: 'Built a React dashboard.' }],
    experience: [{ position: 'Analyst', description: 'Reviewed SQL queries.' }],
    certifications: ['Database fundamentals'],
    summary: 'Responsible for various tools. Improved response times by 25%.',
};
test('recognizes punctuation in skills without matching unrelated words', () => {
    expect(mentions('Modern C++ systems', 'C++')).toBe(true);
    expect(mentions('JavaScript', 'Java')).toBe(false);
    expect(mentions('Node.js developer', 'NodeJS')).toBe(true);
});
test('separates evidence, bare claims, and missing skills', () => {
    const matches = matchSkills(profile, [], 'React, C++, leadership');
    expect(
        Object.fromEntries(matches.map((m) => [m.skill, m.status])),
    ).toMatchObject({
        React: 'Existing',
        'C++': 'Partial',
        Leadership: 'Missing',
    });
    expect(support(profile, [], 'React').status).toBe('Partially supported');
    expect(
        support(profile, [{ skill: 'React', label: 'Demo' }], 'React').status,
    ).toBe('Evidence provided');
});
test('tailoring reorders existing information without inventing skills or changing the master', () => {
    const version = tailor(
        profile,
        [{ skill: 'SQL' }, { skill: 'Docker' }],
        'Database role',
    );
    expect(version.skills).toEqual(['SQL', 'C++', 'React']);
    expect(profile.skills[0]).toBe('C++');
    expect(version.projects).toEqual(profile.projects);
});
test('flags unsupported measurements and vague wording', () => {
    const issues = review(profile, []).map((f) => f.issue);
    expect(issues).toContain('Check the measurement');
    expect(issues).toContain('Contribution is unclear');
});
test('extracts source evidence without assigning authorship', () => {
    const report = inspectFiles([
        { name: 'package.json', text: '{"dependencies":{"react":"18"}}' },
        { name: 'server.py', text: 'app = FastAPI()' },
    ]);
    expect(report.technologies).toEqual(
        expect.arrayContaining(['react', 'Python']),
    );
    expect(report.findings).toContain(
        'HTTP application entry point in server.py',
    );
});
