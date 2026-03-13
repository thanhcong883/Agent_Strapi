import { useState, useCallback } from 'react';
import { Globe, Video, Radio, Server, Database, Mail, Phone, Headset, Copy, Check } from 'lucide-react';
import type { Guide } from '../../types/docs';

interface WelcomeSectionProps {
    guides: Guide[];
    onNavigate: (path: string) => void;
}

const guideIcons: Record<string, any> = {
    cdn: Globe,
    vod: Video,
    live: Radio,
    vps: Server,
    s3: Database,
};

const guideDescriptions: Record<string, string> = {
    cdn: 'Configure and manage global content delivery with EVGCDN.',
    vod: 'Transcode and distribute video on demand content.',
    live: 'Set up live streaming channels with real-time delivery.',
    vps: 'Deploy and manage cloud virtual private servers.',
    s3: 'S3-compatible object storage with global access.',
};

export default function WelcomeSection({ guides, onNavigate }: WelcomeSectionProps) {
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const copyToClipboard = useCallback((text: string, key: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    }, []);

    const handleCardClick = (e: React.MouseEvent, guide: Guide) => {
        e.preventDefault();
        const firstCat = guide.categories?.[0];
        const firstArt = firstCat?.articles?.[0];
        if (firstCat && firstArt) {
            onNavigate(`/doc/${guide.slug}/${firstCat.slug}/${firstArt.slug}`);
        }
    };

    return (
        <section id="welcome">
            <div style={{ marginBottom: '3rem' }}>
                <span style={{
                    display: 'inline-block',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    background: 'rgba(184, 123, 45, 0.1)',
                    color: 'var(--primary)',
                    marginBottom: '1rem',
                }}>
                    Developer Portal
                </span>
                <h1 style={{ fontSize: '3rem', margin: '0.75rem 0', lineHeight: 1.1 }}>
                    Build faster on{' '}
                    <span style={{ color: 'var(--primary)' }}>EVG Cloud</span>
                </h1>
                <p style={{
                    fontSize: '1.15rem',
                    color: 'var(--text-muted)',
                    maxWidth: '700px',
                    lineHeight: 1.7,
                }}>
                    Comprehensive documentation for EVG's cloud services. Select a guide below to get started.
                </p>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '1.25rem',
            }}>
                {guides.map((guide) => {
                    const Icon = guideIcons[guide.code || ''] || Globe;
                    const desc = guideDescriptions[guide.code || ''] || `Explore ${guide.name} documentation.`;
                    const firstCat = guide.categories?.[0];
                    const firstArt = firstCat?.articles?.[0];
                    const href = firstCat && firstArt ? `/doc/${guide.slug}/${firstCat.slug}/${firstArt.slug}` : '#';

                    return (
                        <a
                            key={guide.id}
                            href={href}
                            onClick={(e) => handleCardClick(e, guide)}
                            className="welcome-card"
                        >
                            <div style={{
                                width: '40px',
                                height: '40px',
                                background: 'rgba(184, 123, 45, 0.1)',
                                borderRadius: '10px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: '1rem',
                            }}>
                                <Icon size={20} style={{ color: 'var(--primary)' }} />
                            </div>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                                {guide.name}
                            </h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5, flex: 1 }}>
                                {desc}
                            </p>
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', marginTop: '0.75rem' }}>
                                Read Guide →
                            </span>
                        </a>
                    );
                })}
            </div>

            {/* Support Section */}
            <div className="support-section">
                <div className="support-header">
                    <Headset size={24} style={{ color: 'var(--primary)' }} />
                    <h2>Need Help?</h2>
                </div>
                <p className="support-desc">
                    Our support team is available to help you with any questions or issues.
                </p>
                <div className="support-cards">
                    <button type="button" className="support-card" onClick={() => copyToClipboard('support@evgcloud.com', 'email')}>
                        <Mail size={20} />
                        <div>
                            <div className="support-card-label">Email</div>
                            <div className="support-card-value">support@evgcloud.com</div>
                        </div>
                        {copiedKey === 'email' ? <Check size={16} className="copy-icon copied" /> : <Copy size={16} className="copy-icon" />}
                    </button>
                    <button type="button" className="support-card" onClick={() => copyToClipboard('0985386150', 'thang')}>
                        <Phone size={20} />
                        <div>
                            <div className="support-card-label">Mr Thắng</div>
                            <div className="support-card-value">0985 386 150</div>
                        </div>
                        {copiedKey === 'thang' ? <Check size={16} className="copy-icon copied" /> : <Copy size={16} className="copy-icon" />}
                    </button>
                    <button type="button" className="support-card" onClick={() => copyToClipboard('0934695484', 'cuong')}>
                        <Phone size={20} />
                        <div>
                            <div className="support-card-label">Mr Cường</div>
                            <div className="support-card-value">0934 695 484</div>
                        </div>
                        {copiedKey === 'cuong' ? <Check size={16} className="copy-icon copied" /> : <Copy size={16} className="copy-icon" />}
                    </button>
                </div>
            </div>
        </section>
    );
}
