import { Zap, Box, Shield } from 'lucide-react';
import Badge from '../shared/Badge';
import Card from '../shared/Card';

export default function WelcomeSection() {
    return (
        <section id="welcome">
            <Badge>Developer Portal</Badge>
            <h1 style={{ fontSize: '3.5rem', margin: '1rem 0' }}>
                Build faster on 1 <span style={{ color: 'var(--primary)' }}>EVG Cloud</span>
            </h1>
            <p
                style={{
                    fontSize: '1.25rem',
                    color: 'var(--text-muted)',
                    maxWidth: '800px',
                    marginBottom: '3rem',
                }}
            >
                Comprehensive documentation for EVG's edge services. Deploy global CDN,
                secure storage, and advanced WAF protection with our developer-first API
                and tools.
            </p>

            <div className="grid">
                <Card>
                    <Zap style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
                    <h3>Quick Start</h3>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        Initialize your first CDN zone in under 5 minutes using our CLI or
                        API.
                    </p>
                </Card>
                <Card>
                    <Box style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
                    <h3>Storage S3</h3>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        S3-compatible object storage with global replication and zero latency.
                    </p>
                </Card>
                <Card>
                    <Shield style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
                    <h3>Edge WAF</h3>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        Protect your applications at the edge with custom firewall rules.
                    </p>
                </Card>
            </div>
        </section>
    );
}
