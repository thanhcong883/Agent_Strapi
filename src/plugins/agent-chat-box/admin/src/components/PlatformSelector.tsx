import React from 'react';
import { Button, Box, Typography, Flex } from '@strapi/design-system';

interface Platform { id: number; name: string; }
interface Props {
  platforms: Platform[];
  selectedPlatform: Platform | null;
  onSelect: (p: Platform) => void;
  loading: boolean;
}

const PlatformSelector: React.FC<Props> = ({ platforms, selectedPlatform, onSelect, loading }) => {
  if (loading) {
    return (
      <Box marginBottom={4}>
        <Typography>Loading platforms...</Typography>
      </Box>
    );
  }

  if (!platforms || platforms.length === 0) {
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
        {platforms.map((p) => (
          <Button
            key={p.id}
            variant={selectedPlatform?.id === p.id ? 'default' : 'secondary'}
            onClick={() => onSelect(p)}
            size="L"
          >
            {p.name}
          </Button>
        ))}
      </Flex>
    </Box>
  );
};

export default PlatformSelector;
