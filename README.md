# 烂梗过滤器 (Meme Filter)

一个用于过滤网络烂梗的智能工具，包含后端服务和 Chrome 浏览器扩展。

## 项目结构

```
meme-filter/
├── backend/           # Python Flask 后端服务
│   ├── app.py         # 主应用入口
│   ├── data/          # 数据存储
│   ├── templates/     # HTML 模板
│   └── requirements.txt
│
└── chrome-extension/  # Chrome 浏览器扩展
    ├── manifest.json  # 扩展配置
    ├── content.js     # 内容脚本
    ├── popup.js       # 弹出窗口脚本
    └── icons/         # 扩展图标
```

## 功能特性

- 🤖 智能识别网络烂梗
- 🔍 实时内容过滤
- 📊 统计数据展示
- 🔧 可自定义规则

## 快速开始

### 后端服务

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python app.py
```

### Chrome 扩展

1. 打开 Chrome 浏览器，进入 `chrome://extensions/`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择 `chrome-extension` 文件夹

## 技术栈

- **后端**: Python, Flask
- **前端**: JavaScript, HTML, CSS
- **扩展**: Chrome Extension API

## License

MIT License
