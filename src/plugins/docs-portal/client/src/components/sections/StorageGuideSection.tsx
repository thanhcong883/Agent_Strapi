import CodeBlock from '../shared/CodeBlock';

export default function StorageGuideSection() {
    return (
        <section id="storage-guide">
            <h2>Storage Buckets</h2>
            <p style={{ margin: '1.5rem 0' }}>
                EVG Storage provides S3-compatible object storage with built-in edge
                acceleration. Manage your data using the CLI, API, or any S3-compatible
                tool.
            </p>

            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div style={{ borderLeft: '2px solid var(--primary)', paddingLeft: '1.5rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>Access Control</h4>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        Configure Public, Private, or Signed URL access for each bucket.
                    </p>
                </div>
                <div style={{ borderLeft: '2px solid var(--primary)', paddingLeft: '1.5rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>Lifecycle Rules</h4>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        Automatically transition old data to archive storage or delete after
                        expiry.
                    </p>
                </div>
            </div>

            <CodeBlock>{`# Create a bucket
evg storage mb s3://my-assets --region global`}</CodeBlock>
        </section>
    );
}
