import React from 'react';
import { Button, Flex, Box, Typography } from '@strapi/design-system';

interface Platform {
  id: number;
  name: string;
}

interface PlatformSelectorProps {
  platforms: Platform[];
  selectedPlatform: Platform | null;
  onSelect: (platform: Platform) => void;
  loading: boolean;
}

export const PlatformSelector: React.FC<PlatformSelectorProps> = ({
  platforms,
  selectedPlatform,
  onSelect,
  loading,
}) => {
  if (loading) {
    return (
      <Box marginBottom={4}>
        <Typography>Loading platforms...</Typography>
      </Box>
    );
  }

  if (platforms.length === 0) {
    return (
      <Box marginBottom={4}>
        <Typography textColor="danger600">No platforms found. Please create platforms first.</Typography>
      </Box>
    );
  }

  return (
    <Box marginBottom={4}>
      <Typography variant="sigma" marginBottom={2}>
        Select Platform:
      </Typography>
      <Flex gap={3}>
        {platforms.map((platform) => (
          <Button
            key={platform.id}
            variant={selectedPlatform?.id === platform.id ? 'default' : 'secondary'}
            onClick={() => onSelect(platform)}
            size="L"
          >
            {platform.name}
          </Button>
        ))}
      </Flex>
    </Box>
  );
};

export default PlatformSelector;
