import { useState, useEffect } from 'react';
import type { Category } from '../types/docs';

interface UseDocsDataResult {
    categories: Category[];
    loading: boolean;
    error: string | null;
}

export function useDocsData(): UseDocsDataResult {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch from our custom plugin endpoint which bypasses permission checks
                // and returns simplified data structure
                const response = await fetch('/api/docs-portal/data');
                
                if (!response.ok) {
                    throw new Error(`Error fetching docs data: ${response.statusText}`);
                }

                const data = await response.json();
                
                // The custom endpoint returns the array directly (or wrapped in data depending on Strapi response normalization)
                // strapi.documents returns plain objects, but Strapi controller response might wrap it.
                // Let's handle both cases.
                const items = Array.isArray(data) ? data : (data.data || []);

                const transformedCategories: Category[] = items.map((cat: any) => ({
                    id: cat.id,
                    name: cat.name,
                    slug: cat.slug,
                    articles: (cat.articles || []).map((art: any) => ({
                        id: art.id,
                        title: art.title,
                        slug: art.slug,
                        content: art.content || ''
                    }))
                }));

                setCategories(transformedCategories);
                setLoading(false);
            } catch (err) {
                console.error('Failed to fetch docs data:', err);
                setError(err instanceof Error ? err.message : 'Unknown error occurred');
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    return { categories, loading, error };
}
