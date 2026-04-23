import React from 'react';
import { Box, Text } from 'ink';

export const LogTable = ({ logs }: { logs: any[] }) => {
  if (logs.length === 0) {
    return (
      <Box height={10} justifyContent="center" alignItems="center" borderStyle="round" borderColor="gray">
        <Text dimColor italic>Waiting for events...</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="gray" paddingX={1}>
      <Box>
        <Box width={12}><Text bold color="white">TIME</Text></Box>
        <Box width={22}><Text bold color="white">EVENT ID</Text></Box>
        <Box width={25}><Text bold color="white">TYPE</Text></Box>
        <Box width={12}><Text bold color="white">STATUS</Text></Box>
        <Box width={8}><Text bold color="white">CODE</Text></Box>
        <Text bold color="white">DURATION</Text>
      </Box>
      <Text dimColor>{'─'.repeat(80)}</Text>
      {logs.map((log, i) => {
        const timestamp = log.timestamp ? new Date(log.timestamp) : new Date();
        const date = isNaN(timestamp.getTime()) ? 'Invalid' : timestamp.toLocaleTimeString();
        const status = (log.status || 'unknown').toUpperCase();

        return (
          <Box key={i}>
            <Box width={12}><Text dimColor>{date}</Text></Box>
            <Box width={22}><Text>{log.eventId?.slice(0, 20) || '---'}</Text></Box>
            <Box width={25}><Text color="blue">{log.type || '---'}</Text></Box>
            <Box width={12}>
              <Text color={status === 'DELIVERED' ? 'green' : 'red'}>
                {status}
              </Text>
            </Box>
            <Box width={8}><Text>{log.statusCode || '---'}</Text></Box>
            <Text>{log.durationMs || 0}ms</Text>
          </Box>
        );
      })}
    </Box>
  );
};
