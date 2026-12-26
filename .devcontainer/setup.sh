#!/usr/bin/env bash

set -euo pipefail

cd /workspace

# Restore persistent user configuration
PERSISTENT_CONFIG="$HOME/.persistent-config"

if [ -d "$PERSISTENT_CONFIG" ]; then
    for name in .claude.json .gitconfig; do
        target="$PERSISTENT_CONFIG/$name"
        destination="$HOME/$name"

        if [ ! -e "$target" ]; then
            if [ -f "$destination" ]; then
                cp "$destination" "$target"
            else
                if [ "$name" = ".claude.json" ]; then
                    printf '{}\n' > "$target"
                else
                    touch "$target"
                fi
            fi
        fi

        chmod 600 "$target"
        ln -sfn "$target" "$destination"
    done

    mkdir -p "$PERSISTENT_CONFIG/gh"
    chmod 700 "$PERSISTENT_CONFIG/gh"
fi

# Initialize mounted volume permissions
sudo chown node:node \
    /workspace/node_modules \
    "$HOME/.codex" \
    "$HOME/.claude" \
    "$HOME/.gemini" \
    "$HOME/.npm" \
    "$HOME/.local/share/pnpm/store"

# Configure pnpm
pnpm config set store-dir "$HOME/.local/share/pnpm/store"

# Clear workspace readiness before installing dependencies
rm -f /workspace/node_modules/.workspace-ready

# Install project dependencies
pnpm install --frozen-lockfile

# Build shared workspace dependencies
pnpm --filter @ts-fullstack/shared build

# Initialize backend API declarations
pnpm --filter @ts-fullstack/backend build

# Apply database migrations
pnpm db:migrate

# Signal that application dependencies are ready
touch /workspace/node_modules/.workspace-ready

# Codex MCP processes may not inherit the container's browser path.
# Upgrade the original registration while preserving custom commands and settings.
if ! registration=$(codex mcp get playwright --json 2>/dev/null) ||
    jq -e '.transport | .command == "playwright-mcp" and
        .args == ["--headless", "--isolated", "--browser", "chromium"] and
        .env == null and .env_vars == [] and .cwd == null' <<<"$registration" >/dev/null; then
    codex mcp add playwright --env PLAYWRIGHT_BROWSERS_PATH=/opt/playwright -- \
        playwright-mcp \
        --headless \
        --isolated \
        --browser chromium
fi

# Register project-local shadcn MCP with Codex
if ! codex mcp get shadcn >/dev/null 2>&1; then
    codex mcp add shadcn -- \
        pnpm --dir /workspace/apps/frontend exec shadcn mcp
fi

# Register Playwright MCP with Claude Code
if ! claude mcp get playwright >/dev/null 2>&1; then
    claude mcp add --scope user playwright -- \
        playwright-mcp \
        --headless \
        --isolated \
        --browser chromium
fi

# Verify installed tools
echo "=== Agentic development environment ==="

for tool in \
    node npm pnpm yarn git gh rg fd jq \
    codex claude gemini \
    playwright playwright-cli playwright-mcp
do
    if command -v "$tool" >/dev/null 2>&1; then
        printf "[OK] %s\n" "$tool"
    else
        printf "[MISSING] %s\n" "$tool"
    fi
done

echo "Environment ready."
