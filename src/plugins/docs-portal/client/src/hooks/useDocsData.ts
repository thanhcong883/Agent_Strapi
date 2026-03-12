import { useState, useEffect } from 'react';
import type { Guide } from '../types/docs';

interface UseDocsDataResult {
    guides: Guide[];
    loading: boolean;
    error: string | null;
}

function slugify(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

const SERVER_URL_MAP: Record<string, string> = {
    'headend-api': 'https://live-api.evgcdn.net',
    'evg-cdn-api': 'https://api.evgcdn.net',
    'evgcdn-api': 'https://api.evgcdn.net',
    'evg-storage-api': 'https://storage-api.evgcdn.net',
    'nextidc-api-v1': 'https://storage-api.evgcdn.net',
};

export function useDocsData(): UseDocsDataResult {
    const [guides, setGuides] = useState<Guide[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await fetch('/api/docs-portal/data');

                if (!response.ok) {
                    throw new Error(`Error fetching docs data: ${response.statusText}`);
                }

                const data = await response.json();
                const items = Array.isArray(data) ? data : (data.data || []);

                const transformedGuides: Guide[] = items.map((guide: any) => ({
                    id: guide.id,
                    name: guide.name,
                    slug: guide.slug || slugify(guide.name),
                    code: guide.code,
                    order: guide.order,
                    type: guide.type || 'user-guide',
                    serverUrl: SERVER_URL_MAP[guide.code] || '',
                    categories: (guide.categories || []).map((cat: any) => ({
                        id: cat.id,
                        name: cat.name,
                        slug: cat.slug || slugify(cat.name),
                        articles: (cat.articles || []).map((art: any) => ({
                            id: art.id,
                            title: art.title,
                            slug: art.slug || slugify(art.title),
                            content: art.content || '',
                        })),
                    })),
                }));

                setGuides(transformedGuides);
                setLoading(false);
            } catch (err) {
                console.error('Failed to fetch docs data:', err);
                setError(err instanceof Error ? err.message : 'Unknown error occurred');
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    return { guides, loading, error };
}
