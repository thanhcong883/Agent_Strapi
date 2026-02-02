import React from 'react';
import { Button, Box, Typography, Flex, Badge } from '@strapi/design-system';

interface Platform { id: number; name: string; }
interface Props {
  platforms: Platform[];
  selectedPlatform: Platform | null;
  onSelect: (p: Platform) => void;
  loading: boolean;
  platformUnreads: Record<string | number, number>;
}

const PlatformSelector: React.FC<Props> = ({ platforms, selectedPlatform, onSelect, loading, platformUnreads }) => {
  console.log(' PlatformSelector: Received platformUnreads:', platformUnreads);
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
        {platforms.map((p) => {
          const uCount = platformUnreads[p.id] || platformUnreads[String(p.id)] || 0;
          return (
            <Button
              key={p.id}
              variant={selectedPlatform?.id === p.id ? 'default' : 'secondary'}
              onClick={() => onSelect(p)}
              size="L"
            >
              <Flex gap={2}>
                {p.name}
                {uCount > 0 && (
                  <Badge variant="danger" size="M">
                    {uCount > 99 ? '99+' : uCount}
                  </Badge>
                )}
              </Flex>
            </Button>
          );
        })}
      </Flex>
    </Box>
  );
};

export default PlatformSelector;
