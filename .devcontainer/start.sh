#!/usr/bin/env bash

set -euo pipefail

cd /workspace

CONFIG="/workspace/.devcontainer/supervisord.conf"

if [ ! -f /workspace/node_modules/.workspace-ready ]; then
    echo "[ERROR] Workspace initialization is incomplete."
    exit 1
fi

# Wait for Supervisor to become available.
for attempt in $(seq 1 30); do
    if supervisorctl -c "$CONFIG" pid >/dev/null 2>&1; then
        break
    fi

    sleep 1
done

supervisorctl -c "$CONFIG" pid >/dev/null

start_watcher() {
    local name="$1"

    if supervisorctl -c "$CONFIG" status "$name" |
        grep -q 'RUNNING'; then

        echo "[OK] $name already running"
    else
        supervisorctl -c "$CONFIG" start "$name"
    fi
}

start_watcher shared-watcher
start_watcher backend-types-watcher

supervisorctl -c "$CONFIG" status
