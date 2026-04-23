# 🚀 Webhook Engine

A high-performance, resilient webhook delivery engine built with **NestJS**, **BullMQ**, and **Redis**. Features a real-time Terminal UI (TUI) dashboard for developer-centric monitoring.

## ✨ Features

- **Reliable Delivery:** Asynchronous event processing with BullMQ and Redis/Valkey.
- **Real-time TUI Dashboard:** Monitor deliveries, success rates, and latencies directly from your terminal.
- **Secure:** Built-in HMAC signature verification for secure payload delivery.
- **Scalable:** Designed for high-throughput event fan-out.
- **CLI-First DX:** Manage endpoints, projects, and events without leaving your dev environment.

## 🛠 Tech Stack

- **Backend:** [NestJS](https://nestjs.com/)
- **Queue:** [BullMQ](https://bullmq.io/)
- **State/Cache:** [Redis](https://redis.io/) / [Valkey](https://valkey.io/)
- **TUI:** [Ink](https://github.com/vadimdemedes/ink) (React-based terminal UI)
- **Language:** TypeScript

## 🚀 Getting Started

### Prerequisites

- Node.js (v22+)
- Redis / Valkey server
- pnpm (recommended)

### Installation

```bash
# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env
```

### Running the App

```bash
# Start the API server
npm run dev api

# Start the Delivery Worker
npm run dev worker

# Open the TUI Dashboard
npm run dev dashboard
```

## 📦 Monorepo Structure

- `apps/api`: NestJS API for managing resources.
- `apps/cli`: CLI tool and TUI dashboard.
- `packages/sdk`: TypeScript SDK for easy integration.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
