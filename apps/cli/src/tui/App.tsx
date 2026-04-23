import React, { useState, useEffect } from 'react';
import { Box, Text } from 'ink';
import EventSource from 'eventsource';
import { store, getClient } from '../lib/sdk.js';
import { Header } from './components/Header.js';
import { LogTable } from './components/LogTable.js';

export const App = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [status, setStatus] = useState('Connecting...');
  const [projectId, setProjectId] = useState('');
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const apiKey = store.get('apiKey') as string;
    if (!apiKey) {
      setStatus('Error: Not logged in');
      return;
    }

    const client = getClient();
    const baseUrl = process.env.API_URL || 'http://localhost:3000';
    let es: EventSource;

    // Fetch initial data
    const init = async () => {
      try {
        const [initialLogs, projectStats] = await Promise.all([
          client.getLogs(),
          client.getStats()
        ]);
        setLogs(initialLogs.reverse().slice(0, 20));
        setStats(projectStats);
      } catch (err) {
        // Silently fail if initial fetch fails
      }
    };

    init();

    try {
      es = new EventSource(`${baseUrl}/v1/logs/stream?token=${apiKey}`);

      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'connected') {
            setStatus('Live');
            setProjectId(data.projectId);
          } else if (data.eventId) {
            setLogs((prev) => [data, ...prev].slice(0, 20));
            // Refresh stats occasionally when new events arrive
            client.getStats().then(setStats).catch(() => {});
          }
        } catch (err) {
          // Ignore invalid JSON or data
        }
      };

      es.onerror = (err) => {
        setStatus('Disconnected. Retrying...');
      };
    } catch (err) {
      setStatus('Error: Connection failed');
    }

    return () => {
      if (es) es.close();
    };
  }, []);

  return (
    <Box flexDirection="column" padding={1} minHeight={20}>
      <Header status={status} projectId={projectId} />
      
      {stats && (
        <Box marginTop={1} paddingX={1} borderStyle="single" borderColor="gray">
          <Text>Total: <Text color="white" bold>{stats.totalEvents}</Text></Text>
          <Text>  |  </Text>
          <Text>Success Rate: <Text color="green" bold>{stats.successRate}</Text></Text>
          <Text>  |  </Text>
          <Text>Avg Latency: <Text color="yellow" bold>{stats.avgLatencyMs}ms</Text></Text>
        </Box>
      )}

      <Box marginTop={1} marginBottom={1}>
        <Text bold underline color="cyan">Live Delivery Feed</Text>
      </Box>

      <LogTable logs={logs} />
      
      <Box marginTop={1}>
        <Text dimColor>Press Ctrl+C to exit • Tracking last 20 events</Text>
      </Box>
    </Box>
  );
};
