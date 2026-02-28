#!/bin/bash
# 互联网烂梗过滤器 - 启动脚本

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$SCRIPT_DIR/server.pid"
LOG_FILE="$SCRIPT_DIR/server.log"
VENV_DIR="$SCRIPT_DIR/venv"

# 检查是否已在运行
if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if ps -p "$PID" > /dev/null 2>&1; then
        echo "服务器已在运行 (PID: $PID)"
        echo "访问地址: http://localhost:5000"
        exit 0
    else
        rm -f "$PID_FILE"
    fi
fi

# 检查虚拟环境
if [ ! -d "$VENV_DIR" ]; then
    echo "正在创建虚拟环境..."
    python3 -m venv "$VENV_DIR"
fi

# 激活虚拟环境并安装依赖
echo "正在检查依赖..."
source "$VENV_DIR/bin/activate"
if ! python -c "import flask, flask_cors" 2>/dev/null; then
    echo "正在安装依赖..."
    pip install flask flask-cors -q
fi

# 创建数据目录
mkdir -p "$SCRIPT_DIR/data"

# 启动服务器
echo "正在启动服务器..."
cd "$SCRIPT_DIR"

# 使用 nohup 在后台运行
nohup python app.py > "$LOG_FILE" 2>&1 &
SERVER_PID=$!

# 保存 PID
echo $SERVER_PID > "$PID_FILE"

# 等待服务器启动
echo "等待服务器启动..."
sleep 2

# 检查是否成功启动
if ps -p "$SERVER_PID" > /dev/null 2>&1; then
    echo ""
    echo "===================================="
    echo "✅ 服务器启动成功！"
    echo "===================================="
    echo ""
    echo "📱 Web 管理界面: http://localhost:5000"
    echo "🔌 API 地址: http://localhost:5000/api"
    echo ""
    echo "📊 查看日志: tail -f $LOG_FILE"
    echo "🛑 停止服务: ./stop_server.sh"
    echo "===================================="
else
    echo "❌ 服务器启动失败，请查看日志: $LOG_FILE"
    rm -f "$PID_FILE"
    exit 1
fi
