import Card from '../shared/Card';
import CodeBlock from '../shared/CodeBlock';

export default function CDNGuideSection() {
    return (
        <section id="cdn-guide">
            <h2>CDN Configuration</h2>
            <p style={{ margin: '1.5rem 0' }}>
                Our Content Delivery Network (CDN) caches your content across 200+ global
                edge locations. To get started, configure your origin server and CNAME
                records.
            </p>

            <Card style={{ marginBottom: '2rem', background: 'var(--bg-soft)' }}>
                <h4 style={{ marginBottom: '1rem' }}>Primary Origin</h4>
                <code>origin.yourdomain.com</code>
                <div
                    style={{
                        marginTop: '1rem',
                        color: 'var(--text-muted)',
                        fontSize: '0.9rem',
                    }}
                >
                    Supports HTTP/2, HTTP/3 (QUIC), and TLS 1.3 by default.
                </div>
            </Card>

            <h3>Cache Purging</h3>
            <p>Use the following commands to purge your cache globally or by specific path.</p>
            <CodeBlock>{`# Purge by path
evg cdn purge --path "/images/*" --zone "my-app-zone"

# Purge everything
evg cdn purge --all --zone "my-app-zone"`}</CodeBlock>
        </section>
    );
}
