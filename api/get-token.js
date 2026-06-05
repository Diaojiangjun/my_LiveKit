const { AccessToken } = require('livekit-server-sdk');

// Vercel 要求的 Serverless 函数导出格式
module.exports = async (req, res) => {
    // 1. 允许跨域（CORS），方便你的 Flutter 客户端在任何地方调用
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // 处理预检请求 (OPTIONS)
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // 2. 从 query 中获取参数 (Vercel 会自动解析 req.query)
    const roomName = req.query.room;     // 6位房间号
    const participantName = req.query.name; // 随机生成的用户名

    if (!roomName || !participantName) {
        return res.status(400).json({ error: '缺少房间号（room）或用户名（name）' });
    }

    // 3. 从 Vercel 的环境变量中读取 LiveKit 密钥（千万不要硬编码在代码里！）
    const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
    const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;

    if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
        return res.status(500).json({ error: '服务器未配置 LiveKit 环境变量' });
    }

    try {
        // 4. 创建并签发 Token
        const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
            identity: participantName,
        });

        at.addGrant({ 
            roomJoin: true, 
            room: roomName,
            canPublish: true,
            canSubscribe: true,
            canPublishData: true
        });

        const tokenJwt = await at.toJwt();
        
        // 5. 响应客户端
        return res.status(200).json({ token: tokenJwt });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};