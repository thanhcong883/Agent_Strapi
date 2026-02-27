import { useState, useEffect } from 'react';
import type { Guide } from '../types/docs';

interface UseDocsDataResult {
    guides: Guide[];
    loading: boolean;
    error: string | null;
}

export function useDocsData(): UseDocsDataResult {
    const [guides, setGuides] = useState<Guide[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch từ endpoint custom của plugin, trả về dữ liệu đã populate Guide → Categories → Articles
                const response = await fetch('/api/docs-portal/data');

                if (!response.ok) {
                    throw new Error(`Error fetching docs data: ${response.statusText}`);
                }

                const data = await response.json();

                // strapi.documents trả về plain array; nếu controller wrap thì xử lý thêm
                const items = Array.isArray(data) ? data : (data.data || []);

                const transformedGuides: Guide[] = items.map((guide: any) => ({
                    id: guide.id,
                    name: guide.name,
                    slug: guide.slug,
                    code: guide.code,
                    order: guide.order,
                    categories: (guide.categories || []).map((cat: any) => ({
                        id: cat.id,
                        name: cat.name,
                        slug: cat.slug,
                        articles: (cat.articles || []).map((art: any) => ({
                            id: art.id,
                            title: art.title,
                            slug: art.slug,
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
