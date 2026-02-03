import { Search, ExternalLink } from 'lucide-react';

export default function Header() {
    return (
        <header className="header">
            <div
                className="search-bar"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    background: 'var(--bg-soft)',
                    padding: '0.5rem 1.5rem',
                    borderRadius: '9999px',
                    border: '1px solid var(--border)',
                    width: '400px',
                }}
            >
                <Search style={{ width: '18px', color: 'var(--text-muted)' }} />
                <input
                    type="text"
                    placeholder="Search documentation..."
                    style={{
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        width: '100%',
                        fontFamily: 'inherit',
                    }}
                />
            </div>
            <div
                className="header-actions"
                style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}
            >
                <a
                    href="#"
                    style={{
                        color: 'var(--text-muted)',
                        textDecoration: 'none',
                        fontWeight: 500,
                    }}
                >
                    v2.4.0
                </a>
                <a href="https://evgcloud.com/" className="btn-primary">
                    Visit Cloud Portal
                    <ExternalLink style={{ width: '16px' }} />
                </a>
            </div>
        </header>
    );
}
