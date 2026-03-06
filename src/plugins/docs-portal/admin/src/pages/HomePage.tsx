import {
  Main,
  ContentLayout,
  HeaderLayout,
  Box,
  Typography,
  Divider,
  Loader,
} from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import { useIntl } from 'react-intl';
import { getTranslation } from '../utils/getTranslation';
import { useEffect, useState, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import styled from 'styled-components';

// Styled Link to remove default anchor styles
const StyledLink = styled(Link)`
  text-decoration: none;
  color: inherit;
  display: block;
  &:hover {
    text-decoration: none;
  }
`;

const HomePage = () => {
  const { formatMessage } = useIntl();
  const { get } = useFetchClient();
  const [guides, setGuides] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data } = await get('/docs-portal/docs-data');
        setGuides(data);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <Main aria-busy="true">
        <HeaderLayout
          title={formatMessage({ id: getTranslation('plugin.name') })}
          subtitle="Documentation Portal"
        />
        <ContentLayout>
          <Box padding={8} background="neutral0">
            <Loader>Loading content...</Loader>
          </Box>
        </ContentLayout>
      </Main>
    );
  }

  return (
    <Main>
      <HeaderLayout
        title={formatMessage({ id: getTranslation('plugin.name') })}
        subtitle="Documentation Portal"
      />
      <ContentLayout>
        <Box background="neutral0" padding={0} shadow="filterShadow" hasRadius style={{ height: 'calc(100vh - 120px)', overflow: 'hidden' }}>
          <DocsViewer guides={guides} />
        </Box>
      </ContentLayout>
    </Main>
  );
};

const DocsViewer = ({ guides }: { guides: any[] }) => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const currentDocId = searchParams.get('doc');
  
  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({});
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const userGuides = guides.filter(g => g.type === 'user-guide' || (!g.type && !g.code.endsWith('-api')));
  const apiGuides = guides.filter(g => g.type === 'api-reference' || (!g.type && g.code.endsWith('-api')));

  // Find selected article and its parent structure
  const { selectedArticle, parentGuideId, parentCategoryId } = useMemo(() => {
      if (!currentDocId) return { selectedArticle: null, parentGuideId: null, parentCategoryId: null };
      
      for (const g of guides) {
          for (const c of g.categories || []) {
              const a = c.articles?.find((art: any) => art.documentId === currentDocId || String(art.id) === currentDocId);
              if (a) {
                  return { selectedArticle: a, parentGuideId: g.id, parentCategoryId: c.id };
              }
          }
      }
      return { selectedArticle: null, parentGuideId: null, parentCategoryId: null };
  }, [currentDocId, guides]);

  // Auto-expand when article changes
  useEffect(() => {
      if (parentGuideId) {
          setExpandedGuides(prev => ({ ...prev, [parentGuideId]: true }));
      }
      if (parentCategoryId) {
          setExpandedCategories(prev => ({ ...prev, [parentCategoryId]: true }));
      }
  }, [parentGuideId, parentCategoryId]);

  const toggleGuide = (id: string) => {
    setExpandedGuides(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCategory = (id: string) => {
    setExpandedCategories(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const isWelcome = !selectedArticle;

  if (guides.length === 0) {
      return <Box padding={8}><Typography>No documentation available.</Typography></Box>;
  }

  return (
    <Box display="flex" style={{ height: '100%' }}>
      {/* Sidebar */}
      <Box 
        style={{ width: '320px', flexShrink: 0, borderRight: '1px solid #eaeaef', overflowY: 'auto', background: '#f6f6f9' }} 
        padding={4}
      >
        {/* Welcome Item - BIGGEST */}
        <Box paddingBottom={6}>
            <StyledLink to={{ search: '' }}>
                <Box 
                    background={isWelcome ? '#e0e0ff' : 'transparent'}
                    padding={3}
                    hasRadius
                    style={{ cursor: 'pointer' }}
                >
                    <Typography variant="beta" fontWeight="bold" textColor={isWelcome ? "primary600" : "neutral800"}>
                        WELCOME
                    </Typography>
                </Box>
            </StyledLink>
        </Box>

        {/* User Guide Section */}
        <Box paddingBottom={4}>
            <Box paddingBottom={2} borderBottom="1px solid #eaeaef" marginBottom={2}>
              <Typography variant="sigma" fontWeight="bold" textColor="neutral600" textTransform="uppercase">
                User Guide
              </Typography>
            </Box>
            <Box paddingLeft={0}>
              {userGuides.map(guide => (
                <Box key={guide.id} paddingBottom={1}>
                  <button
                    onClick={() => toggleGuide(guide.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                      padding: '8px 0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <Typography variant="delta" fontWeight="bold" textColor="neutral800">
                      {guide.name}
                    </Typography>
                    <Typography variant="pi" textColor="neutral500">
                      {expandedGuides[guide.id] ? '▼' : '▶'}
                    </Typography>
                  </button>

                  {expandedGuides[guide.id] && (
                    <Box paddingLeft={2}>
                      {guide.categories?.map((cat: any) => (
                          <Box key={cat.id} paddingBottom={1}>
                              <button
                                onClick={() => toggleCategory(cat.id)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  width: '100%',
                                  padding: '6px 0',
                                  display: 'flex',
                                  alignItems: 'center'
                                }}
                              >
                                <Typography variant="pi" fontWeight="bold" textColor="neutral600" textTransform="uppercase">
                                  {cat.name}
                                </Typography>
                              </button>

                              {expandedCategories[cat.id] && (
                                <Box as="ul" paddingLeft={2} marginTop={1} style={{ borderLeft: '2px solid #dcdce4' }}>
                                  {cat.articles?.map((art: any) => {
                                    const isActive = selectedArticle?.id === art.id;
                                    return (
                                        <Box as="li" key={art.id} marginBottom={1} style={{ listStyle: 'none' }}>
                                            <StyledLink to={{ search: `?doc=${art.documentId || art.id}` }}>
                                                <Box 
                                                    padding={2}
                                                    background={isActive ? '#e0e0ff' : 'transparent'}
                                                    hasRadius
                                                >
                                                    <Typography 
                                                        variant="omega" 
                                                        textColor={isActive ? "primary600" : "neutral700"}
                                                        fontWeight={isActive ? "bold" : "normal"}
                                                    >
                                                        {art.title}
                                                    </Typography>
                                                </Box>
                                            </StyledLink>
                                        </Box>
                                    );
                                  })}
                                </Box>
                              )}
                          </Box>
                      ))}
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
        </Box>

        {/* API Reference Section */}
        <Box paddingBottom={4}>
            <Box paddingBottom={2} borderBottom="1px solid #eaeaef" marginBottom={2}>
              <Typography variant="sigma" fontWeight="bold" textColor="neutral600" textTransform="uppercase">
                API Reference
              </Typography>
            </Box>
            <Box paddingLeft={0}>
                {apiGuides.length > 0 ? apiGuides.map(guide => (
                    <Box key={guide.id} paddingBottom={1}>
                        <Typography variant="omega" textColor="neutral600">{guide.name}</Typography>
                    </Box>
                )) : (
                    <Typography variant="omega" textColor="neutral500" style={{ fontStyle: 'italic' }}>
                        Coming soon...
                    </Typography>
                )}
            </Box>
        </Box>
      </Box>

      {/* Content */}
      <Box flex={1} padding={8} style={{ overflowY: 'auto', background: 'white' }}>
        {isWelcome ? (
            <Box maxWidth="1000px" margin="0 auto">
                <Typography variant="alpha" as="h1" paddingBottom={6}>Welcome to EVG Cloud Documentation</Typography>
                <Typography variant="epsilon" as="p" paddingBottom={8} textColor="neutral600">
                    Select a guide below to get started with EVG Cloud services.
                </Typography>
                
                <Box 
                    style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', 
                        gap: '24px' 
                    }}
                >
                    {userGuides.map(guide => {
                        // Find first article link
                        let firstLink = '';
                        if (guide.categories?.[0]?.articles?.[0]) {
                            const art = guide.categories[0].articles[0];
                            firstLink = `?doc=${art.documentId || art.id}`;
                        }

                        return (
                            <StyledLink 
                                key={guide.id} 
                                to={firstLink ? { search: firstLink } : { search: '' }}
                                style={{ height: '100%' }}
                            >
                                <Box
                                    background="neutral0"
                                    borderColor="neutral200"
                                    hasRadius
                                    padding={6}
                                    shadow="tableShadow"
                                    style={{
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                        border: '1px solid #eaeaef'
                                    }}
                                    onMouseEnter={(e: any) => {
                                        e.currentTarget.style.transform = 'translateY(-4px)';
                                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(33, 33, 52, 0.15)';
                                        e.currentTarget.style.borderColor = '#4945ff';
                                    }}
                                    onMouseLeave={(e: any) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = '0 1px 4px rgba(33, 33, 52, 0.1)';
                                        e.currentTarget.style.borderColor = '#eaeaef';
                                    }}
                                >
                                    <Typography variant="beta" fontWeight="bold" marginBottom={2} textColor="neutral800">
                                        {guide.name}
                                    </Typography>
                                    <Box style={{ flex: 1 }}>
                                        <Typography variant="omega" textColor="neutral600">
                                            Explore the documentation for {guide.name}.
                                        </Typography>
                                    </Box>
                                    <Box marginTop={4} style={{ display: 'flex', alignItems: 'center', color: '#4945ff' }}>
                                        <Typography variant="pi" fontWeight="bold" textColor="primary600">Read Guide</Typography>
                                        <span style={{ marginLeft: '8px' }}>→</span>
                                    </Box>
                                </Box>
                            </StyledLink>
                        );
                    })}
                </Box>
            </Box>
        ) : selectedArticle ? (
            <Box maxWidth="800px" margin="0 auto">
                <Typography variant="alpha" as="h1" paddingBottom={6}>{selectedArticle.title}</Typography>
                <Divider />
                <Box paddingTop={6}>
                    <div className="doc-content" style={{ whiteSpace: 'pre-wrap', fontFamily: 'system-ui, sans-serif', lineHeight: 1.6, fontSize: '16px', color: '#32324d' }}>
                        {selectedArticle.content}
                    </div>
                </Box>
            </Box>
        ) : (
            <Box paddingTop={8} style={{ textAlign: 'center' }}>
                <Typography variant="beta" textColor="neutral600">Select an article to view content.</Typography>
            </Box>
        )}
      </Box>
    </Box>
  );
};

export { HomePage };
