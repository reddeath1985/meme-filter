# 互联网烂梗过滤器 - 后端服务

🛡️ 为 Chrome 扩展提供 API 服务和 Web 管理后台

## 快速开始

### 1. 安装依赖

```bash
# 创建虚拟环境并安装依赖
python3 -m venv venv
source venv/bin/activate
pip install flask flask-cors
```

### 2. 启动服务

```bash
./start_server.sh
```

服务将在 http://localhost:5000 启动

## 管理后台

访问 http://localhost:5000 打开 Web 管理界面

功能：
- 📚 词库管理（添加/删除/分类）
- 📃 白名单管理
- 📤 数据导入导出

## API 文档

### Chrome 扩展接口

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/extension/memes` | GET | 获取词库列表 |
| `/api/extension/whitelist` | GET | 获取白名单 |

### 管理后台接口

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/admin/memes` | GET/POST/PUT/DELETE | 词库管理 |
| `/api/admin/whitelist` | GET/POST/DELETE | 白名单管理 |
| `/api/stats` | GET | 统计信息 |
| `/api/export` | GET | 导出数据 |
| `/api/import` | POST | 导入数据 |

## 常用命令

```bash
# 启动服务
./start_server.sh

# 停止服务
./stop_server.sh

# 查看日志
./view_logs.sh

# 查看状态
curl http://localhost:5000/api/stats
```

## 数据存储

数据存储在 `data/` 目录下：
- `memes.json` - 词库数据
- `whitelist.json` - 白名单数据
- `config.json` - 配置文件

## 部署到服务器

### 使用 systemd 服务（推荐）

创建服务文件 `/etc/systemd/system/meme-filter.service`：

```ini
[Unit]
Description=Meme Filter Backend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/meme-filter-backend
Environment="PATH=/path/to/venv/bin"
ExecStart=/path/to/venv/bin/python app.py
Restart=always

[Install]
WantedBy=multi-user.target
```

启动服务：

```bash
sudo systemctl enable meme-filter
sudo systemctl start meme-filter
```

## 许可证

MIT License
