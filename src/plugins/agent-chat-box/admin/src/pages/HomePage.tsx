import React, { useState, useEffect } from 'react';
import { Main, Box, Typography } from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import { PlatformSelector } from '../components/PlatformSelector';
import { PLUGIN_ID } from '../pluginId';

interface Platform {
  id: number;
  name: string;
}

export const HomePage: React.FC = () => {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | null>(null);
  const [loading, setLoading] = useState(true);

  const { get } = useFetchClient();

  const PATH = `/${PLUGIN_ID}/platforms`;

  useEffect(() => {
    loadPlatforms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPlatforms = async () => {
    try {
      setLoading(true);
      const res = await get(PATH);
      const payload = res?.data || res;
      const data = payload?.data || payload || [];
      const platformsData = Array.isArray(data) ? data : [];
      setPlatforms(platformsData);

      if (platformsData.length > 0) {
        setSelectedPlatform(platformsData[0]);
      }
    } catch (error) {
      console.error('Failed to load platforms:', error);
      setPlatforms([]);
      setSelectedPlatform(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlatform = (platform: Platform) => {
    setSelectedPlatform(platform);
  };

  return (
    <Main>
      <Box padding={8}>
        <Typography variant="alpha" marginBottom={4}>
          Agent Chat Box
        </Typography>

        <PlatformSelector
          platforms={platforms}
          selectedPlatform={selectedPlatform}
          onSelect={handleSelectPlatform}
          loading={loading}
        />

        {selectedPlatform && (
          <Box marginTop={4} padding={4} background="neutral100" hasRadius>
            <Typography>
              Selected Platform: <strong>{selectedPlatform.name}</strong> (ID: {selectedPlatform.id})
            </Typography>
          </Box>
        )}

        {!loading && platforms.length === 0 && (
          <Box marginTop={4} padding={4} background="danger100" hasRadius>
            <Typography textColor="danger700" fontWeight="bold">
              No platforms found in database!
            </Typography>
            <Typography textColor="danger600" marginTop={2}>
              Please create platforms in Content Manager first:
            </Typography>
            <Typography textColor="danger600">
              Content Manager → Platform → Add new entry
            </Typography>
          </Box>
        )}
      </Box>
    </Main>
  );
};

export default HomePage;
