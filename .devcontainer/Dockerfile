FROM mcr.microsoft.com/devcontainers/javascript-node:24-bookworm

USER root

ENV DEBIAN_FRONTEND=noninteractive

# Tools for autonomous coding and diagnostics
RUN apt-get update && apt-get install -y --no-install-recommends \
    ripgrep \
    fd-find \
    jq \
    tree \
    curl \
    wget \
    unzip \
    zip \
    lsof \
    procps \
    less \
    sqlite3 \
    python3 \
    make \
    g++ \
    bubblewrap \
    supervisor \
    && rm -rf /var/lib/apt/lists/*

# Standardize command names
RUN ln -sf /usr/bin/fdfind /usr/local/bin/fd

# Package managers and coding agents
RUN npm install -g \
    pnpm@12.30.1 \
    @openai/codex@0.180.0 \
    @anthropic-ai/claude-code@2.1.358 \
    @google/gemini-cli@0.74.1

# Playwright browser automation
RUN npm install -g \
    playwright@1.66.1 \
    @playwright/mcp@0.0.88 \
    @playwright/cli@0.1.27

# Environment configuration
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/playwright
ENV PNPM_HOME=/home/node/.local/share/pnpm
ENV PATH="${PNPM_HOME}:${PATH}"

# MCP can depend on a different Chromium revision than standalone Playwright.
RUN playwright install --with-deps chromium \
    && playwright-mcp install-browser --no-remove chromium \
    && chmod -R a+rX /opt/playwright \
    && rm -rf /var/lib/apt/lists/*

# Persistent agent configuration and package caches
RUN mkdir -p \
    /home/node/.codex \
    /home/node/.claude \
    /home/node/.gemini \
    /home/node/.npm \
    /home/node/.cache \
    /home/node/.local/share/pnpm/store \
    && chown -R node:node /home/node

USER node

WORKDIR /workspace
