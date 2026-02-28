#!/usr/bin/env python3
"""
互联网烂梗过滤器 - 后端服务
提供API接口供Chrome扩展使用
"""

from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
from datetime import datetime, timedelta
import json
import os

app = Flask(__name__)
CORS(app, origins="*")  # 允许所有来源，生产环境应该限制

# 数据存储路径
DATA_DIR = os.path.dirname(os.path.abspath(__file__))
MEMES_FILE = os.path.join(DATA_DIR, 'data', 'memes.json')
WHITELIST_FILE = os.path.join(DATA_DIR, 'data', 'whitelist.json')
CONFIG_FILE = os.path.join(DATA_DIR, 'data', 'config.json')

# 确保数据目录存在
os.makedirs(os.path.dirname(MEMES_FILE), exist_ok=True)

# 默认词库
DEFAULT_MEMES = [
    {"word": "yyds", "replace": "[永远的神]", "category": "缩写梗"},
    {"word": "emo", "replace": "[情绪低落]", "category": "缩写梗"},
    {"word": "绝绝子", "replace": "[太绝了]", "category": "抖音/快手梗"},
    {"word": "栓Q", "replace": "[谢谢]", "category": "抖音/快手梗"},
    {"word": "破防", "replace": "[被感动]", "category": "游戏梗"},
    {"word": "内卷", "replace": "[过度竞争]", "category": "抽象话"},
    {"word": "躺平", "replace": "[放弃竞争]", "category": "抽象话"},
    {"word": "摆烂", "replace": "[破罐子破摔]", "category": "抽象话"},
    {"word": "凡尔赛", "replace": "[低调炫耀]", "category": "抽象话"},
    {"word": "社死", "replace": "[尴尬时刻]", "category": "抽象话"},
    {"word": "xswl", "replace": "[笑死我了]", "category": "缩写梗"},
    {"word": "awsl", "replace": "[啊我死了]", "category": "缩写梗"},
    {"word": "u1s1", "replace": "[有一说一]", "category": "缩写梗"},
    {"word": "nsdd", "replace": "[你说得对]", "category": "缩写梗"},
    {"word": "gkd", "replace": "[搞快点]", "category": "缩写梗"},
    {"word": "zqsg", "replace": "[真情实感]", "category": "缩写梗"},
    {"word": "bhys", "replace": "[不好意思]", "category": "缩写梗"},
    {"word": "srds", "replace": "[虽然但是]", "category": "缩写梗"},
    {"word": "yjgj", "replace": "[有句讲句]", "category": "缩写梗"},
    {"word": "pyq", "replace": "[朋友圈]", "category": "缩写梗"},
    {"word": "rxl", "replace": "[热效率]", "category": "缩写梗"},
    {"word": "家人们", "replace": "[朋友们]", "category": "抖音/快手梗"},
    {"word": "谁懂啊", "replace": "[难以理解]", "category": "抖音/快手梗"},
    {"word": "天花板", "replace": "[顶级水平]", "category": "抖音/快手梗"},
    {"word": "氛围感", "replace": "[气氛感觉]", "category": "抖音/快手梗"},
    {"word": "集美们", "replace": "[姐妹们]", "category": "微博/小红书梗"},
    {"word": "种草", "replace": "[推荐购买]", "category": "微博/小红书梗"},
    {"word": "拔草", "replace": "[不再购买]", "category": "微博/小红书梗"},
    {"word": "避雷", "replace": "[避免踩坑]", "category": "微博/小红书梗"},
    {"word": "安利", "replace": "[强烈推荐]", "category": "微博/小红书梗"},
    {"word": "芜湖", "replace": "[起飞]", "category": "游戏梗"},
    {"word": "起飞", "replace": "[开始成功]", "category": "游戏梗"},
    {"word": "gg", "replace": "[游戏结束]", "category": "游戏梗"},
    {"word": "寄了", "replace": "[完蛋了]", "category": "游戏梗"},
    {"word": "666", "replace": "[很厉害]", "category": "游戏梗"},
    {"word": "不会吧不会吧", "replace": "[难以置信]", "category": "抽象话"},
    {"word": "就这？", "replace": "[不过如此]", "category": "抽象话"},
    {"word": "啊这", "replace": "[无语]", "category": "抽象话"},
    {"word": "蚌埠住了", "replace": "[忍不住笑了]", "category": "抽象话"},
    {"word": "赢麻了", "replace": "[大获全胜]", "category": "抽象话"},
    {"word": "麻了", "replace": "[麻木了]", "category": "抽象话"},
    {"word": "典", "replace": "[经典]", "category": "抽象话"},
    {"word": "孝", "replace": "[孝顺]", "category": "抽象话"},
    {"word": "急", "replace": "[着急了]", "category": "抽象话"},
    {"word": "乐", "replace": "[搞笑]", "category": "抽象话"},
    {"word": "批", "replace": "[贬义词]", "category": "抽象话"},
    {"word": "真下头", "replace": "[让人失望]", "category": "抽象话"},
    {"word": "无语子", "replace": "[无语]", "category": "抽象话"},
    {"word": "我真的会谢", "replace": "[我真的会感谢]", "category": "抽象话"},
    {"word": "特种兵式", "replace": "[高强度]", "category": "抽象话"},
    {"word": "挖呀挖", "replace": "[儿童歌曲]", "category": "抽象话"},
    {"word": "显眼包", "replace": "[显眼的人]", "category": "抽象话"},
    {"word": "i人/e人", "replace": "[内向/外向]", "category": "抽象话"},
    {"word": "city不city", "replace": "[时髦不时髦]", "category": "抽象话"},
    {"word": "那咋了", "replace": "[那又怎样]", "category": "抽象话"},
    {"word": "松弛感", "replace": "[从容淡定]", "category": "抽象话"},
    {"word": "水灵灵地", "replace": "[可爱的样子]", "category": "抽象话"}
]

# 默认白名单
DEFAULT_WHITELIST = [
    "*.example.com",
    "localhost",
    "127.0.0.1"
]

# 加载数据
def load_data():
    memes = DEFAULT_MEMES.copy()
    whitelist = DEFAULT_WHITELIST.copy()
    config = {}
    
    if os.path.exists(MEMES_FILE):
        try:
            with open(MEMES_FILE, 'r', encoding='utf-8') as f:
                memes = json.load(f)
        except:
            pass
    
    if os.path.exists(WHITELIST_FILE):
        try:
            with open(WHITELIST_FILE, 'r', encoding='utf-8') as f:
                whitelist = json.load(f)
        except:
            pass
    
    if os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, 'r', encoding='utf-8') as f:
                config = json.load(f)
        except:
            pass
    
    return memes, whitelist, config

def save_memes(memes):
    with open(MEMES_FILE, 'w', encoding='utf-8') as f:
        json.dump(memes, f, ensure_ascii=False, indent=2)

def save_whitelist(whitelist):
    with open(WHITELIST_FILE, 'w', encoding='utf-8') as f:
        json.dump(whitelist, f, ensure_ascii=False, indent=2)

def save_config(config):
    with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
        json.dump(config, f, ensure_ascii=False, indent=2)

# API路由
@app.route('/')
def index():
    return render_template('dashboard.html')

@app.route('/manage')
def manage():
    return render_template('index.html')

@app.route('/whitelist')
def whitelist_page():
    return render_template('whitelist.html')

@app.route('/api/extension/memes', methods=['GET'])
def get_memes():
    """获取词库列表 - 供Chrome扩展使用"""
    memes, _, _ = load_data()
    return jsonify({
        "memes": memes,
        "count": len(memes),
        "updated": datetime.now().isoformat()
    })

@app.route('/api/extension/whitelist', methods=['GET'])
def get_whitelist():
    """获取白名单列表 - 供Chrome扩展使用"""
    _, whitelist, _ = load_data()
    return jsonify({
        "whitelist": whitelist,
        "count": len(whitelist)
    })

@app.route('/api/admin/memes', methods=['GET', 'POST', 'PUT', 'DELETE'])
def admin_memes():
    """管理词库 - Web管理后台使用"""
    memes, _, _ = load_data()
    
    if request.method == 'GET':
        # 获取分页参数
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        # 限制每页最大数量
        if per_page > 100:
            per_page = 100
        if per_page < 1:
            per_page = 10
        if page < 1:
            page = 1
        
        total = len(memes)
        total_pages = (total + per_page - 1) // per_page
        
        # 计算切片范围
        start = (page - 1) * per_page
        end = start + per_page
        
        return jsonify({
            "memes": memes[start:end],
            "count": len(memes[start:end]),
            "total": total,
            "page": page,
            "per_page": per_page,
            "total_pages": total_pages
        })
    
    elif request.method == 'POST':
        data = request.get_json()
        word = data.get('word', '').strip()
        replace = data.get('replace', '').strip()
        category = data.get('category', '').strip()
        
        if not word:
            return jsonify({"error": "词汇不能为空"}), 400
        
        # 检查是否已存在
        if any(m['word'] == word for m in memes):
            return jsonify({"error": "词汇已存在"}), 400
        
        new_meme = {
            "word": word,
            "replace": replace or '[已过滤]',
            "category": category or '自定义',
            "created_at": datetime.now().isoformat()
        }
        memes.append(new_meme)
        save_memes(memes)
        
        return jsonify({
            "success": True,
            "meme": new_meme,
            "count": len(memes)
        })
    
    elif request.method == 'PUT':
        data = request.get_json()
        old_word = data.get('old_word', '').strip()
        new_word = data.get('word', '').strip()
        replace = data.get('replace', '').strip()
        category = data.get('category', '').strip()
        
        if not old_word or not new_word:
            return jsonify({"error": "词汇不能为空"}), 400
        
        # 查找并更新
        for meme in memes:
            if meme['word'] == old_word:
                meme['word'] = new_word
                meme['replace'] = replace or meme.get('replace', '[已过滤]')
                meme['category'] = category or meme.get('category', '自定义')
                meme['updated_at'] = datetime.now().isoformat()
                save_memes(memes)
                return jsonify({
                    "success": True,
                    "meme": meme
                })
        
        return jsonify({"error": "词汇不存在"}), 404
    
    elif request.method == 'DELETE':
        word = request.args.get('word', '').strip()
        if not word:
            return jsonify({"error": "词汇不能为空"}), 400
        
        memes = [m for m in memes if m['word'] != word]
        save_memes(memes)
        
        return jsonify({
            "success": True,
            "count": len(memes)
        })

@app.route('/api/admin/whitelist', methods=['GET', 'POST', 'DELETE'])
def admin_whitelist():
    """管理白名单 - Web管理后台使用"""
    _, whitelist, _ = load_data()
    
    if request.method == 'GET':
        return jsonify({
            "whitelist": whitelist,
            "count": len(whitelist)
        })
    
    elif request.method == 'POST':
        data = request.get_json()
        domain = data.get('domain', '').strip().lower()
        
        if not domain:
            return jsonify({"error": "域名不能为空"}), 400
        
        # 验证域名格式
        if not domain.startswith('*.') and '.' not in domain:
            return jsonify({"error": "域名格式不正确"}), 400
        
        if domain in whitelist:
            return jsonify({"error": "域名已存在"}), 400
        
        whitelist.append(domain)
        save_whitelist(whitelist)
        
        return jsonify({
            "success": True,
            "domain": domain,
            "count": len(whitelist)
        })
    
    elif request.method == 'DELETE':
        domain = request.args.get('domain', '').strip()
        if not domain:
            return jsonify({"error": "域名不能为空"}), 400
        
        whitelist = [d for d in whitelist if d != domain]
        save_whitelist(whitelist)
        
        return jsonify({
            "success": True,
            "count": len(whitelist)
        })

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """获取统计信息"""
    memes, whitelist, config = load_data()
    
    return jsonify({
        "memes_count": len(memes),
        "whitelist_count": len(whitelist),
        "categories": list(set(m.get('category', '未分类') for m in memes)),
        "updated": datetime.now().isoformat()
    })

@app.route('/api/dashboard', methods=['GET'])
def get_dashboard():
    """获取驾驶舱统计数据"""
    memes, whitelist, config = load_data()
    
    # 按分类统计
    category_stats = {}
    for meme in memes:
        cat = meme.get('category', '未分类')
        category_stats[cat] = category_stats.get(cat, 0) + 1
    
    # 按创建时间统计（最近30天）
    from datetime import datetime, timedelta
    now = datetime.now()
    daily_stats = {}
    for i in range(30):
        date = (now - timedelta(days=i)).strftime('%Y-%m-%d')
        daily_stats[date] = 0
    
    for meme in memes:
        created = meme.get('created_at', '')
        if created:
            try:
                date = created.split('T')[0]
                if date in daily_stats:
                    daily_stats[date] += 1
            except:
                pass
    
    # 替换词统计（有自定义替换词的）
    replace_stats = {
        'with_replace': len([m for m in memes if m.get('replace')]),
        'without_replace': len([m for m in memes if not m.get('replace')])
    }
    
    return jsonify({
        "total_memes": len(memes),
        "total_whitelist": len(whitelist),
        "category_stats": category_stats,
        "daily_stats": daily_stats,
        "replace_stats": replace_stats,
        "updated": datetime.now().isoformat()
    })

@app.route('/api/import', methods=['POST'])
def import_data():
    """导入词库数据"""
    data = request.get_json()
    
    if 'memes' in data:
        save_memes(data['memes'])
    
    if 'whitelist' in data:
        save_whitelist(data['whitelist'])
    
    return jsonify({
        "success": True,
        "message": "导入成功"
    })

@app.route('/api/export', methods=['GET'])
def export_data():
    """导出词库数据"""
    memes, whitelist, config = load_data()
    
    return jsonify({
        "version": "1.3.4",
        "exportDate": datetime.now().isoformat(),
        "memes": memes,
        "whitelist": whitelist
    })

# 错误处理
@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Internal server error"}), 500

if __name__ == '__main__':
    # 初始化数据
    if not os.path.exists(MEMES_FILE):
        save_memes(DEFAULT_MEMES)
    
    if not os.path.exists(WHITELIST_FILE):
        save_whitelist([])
    
    print("=" * 50)
    print("🛡️ 互联网烂梗过滤器 - 后端服务")
    print("=" * 50)
    print(f"API地址: http://0.0.0.0:5000")
    print(f"词库文件: {MEMES_FILE}")
    print("=" * 50)
    
    app.run(host='0.0.0.0', port=5000, debug=True)
