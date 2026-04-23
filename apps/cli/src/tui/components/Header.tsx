import React from 'react';
import { Box, Text } from 'ink';

export const Header = ({ status, projectId }: { status: string, projectId: string }) => (
  <Box justifyContent="space-between" borderStyle="round" borderColor="cyan" paddingX={1}>
    <Box>
      <Text bold color="cyan">Webhook Engine </Text>
      <Text dimColor>v0.1.0</Text>
    </Box>
    <Box>
      <Text dimColor>Project: </Text>
      <Text color="yellow">{projectId || '---'}</Text>
      <Text>  |  </Text>
      <Text dimColor>Status: </Text>
      <Text color={status === 'Live' ? 'green' : (status.includes('Error') ? 'red' : 'yellow')}>{status}</Text>
    </Box>
  </Box>
);
