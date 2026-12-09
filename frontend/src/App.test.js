import { render, screen } from '@testing-library/react';
import ResumePreview from './components/ResumePreview';

test.each(['modern', 'classic', 'minimal', 'executive', 'editorial'])('%s keeps the website and project link in the resume', (template) => {
    render(<ResumePreview resume={{
        template,
        name: 'Alex Morgan',
        website: 'alex.example.com',
        projects: [{ title: 'Portfolio redesign', link: 'portfolio.example.com' }],
    }} />);

    expect(screen.getByRole('heading', { name: 'Alex Morgan' })).toBeInTheDocument();
    expect(screen.getByText(/alex\.example\.com/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Portfolio redesign' }))
        .toHaveAttribute('href', 'https://portfolio.example.com');
});
