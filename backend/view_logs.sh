#!/bin/bash
# 互联网烂梗过滤器 - 查看日志脚本

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="$SCRIPT_DIR/server.log"

if [ ! -f "$LOG_FILE" ]; then
    echo "日志文件不存在: $LOG_FILE"
    exit 1
fi

echo "正在查看日志 (按 Ctrl+C 退出)..."
echo "===================================="
tail -f "$LOG_FILE"
