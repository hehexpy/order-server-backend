/**
 * OrderServer 后端服务器
 *
 * 功能：
 * 1. 接收客户端的HTTP POST请求（订单）
 * 2. 通过WebSocket推送订单到服务端应用
 *
 * 技术栈：
 * - Express: HTTP服务器框架
 * - ws: WebSocket库
 * - cors: 跨域支持
 *
 * 对比原生Android：
 * - 这个服务器相当于原生Android的NanoHTTPD
 * - 但是是运行在电脑上的独立服务器
 */

// 导入模块（类似Kotlin的import）
const express = require('express')
const cors = require('cors')
const { WebSocketServer } = require('ws')

// 创建Express应用（类似创建HTTP服务器实例）
const app = express()

// 配置中间件
app.use(cors()) // 允许跨域请求
app.use(express.json()) // 解析JSON请求体

// 存储所有WebSocket连接（服务端应用的连接）
const wsClients = new Set()

// 存储订单历史
const orderHistory = []

/**
 * 健康检查接口
 * GET /
 */
app.get('/', (req, res) => {
  res.json({
    status: 'running',
    message: '订单服务器运行中',
    connectedClients: wsClients.size,
    totalOrders: orderHistory.length
  })
})

/**
 * 接收订单接口
 * POST /order
 *
 * 对比原生Android的OrderHttpServer.handleOrderRequest()
 */
app.post('/order', (req, res) => {
  try {
    // 获取订单数据
    const order = req.body

    console.log('收到订单:', order)

    // 验证订单数据
    if (!order.items || !Array.isArray(order.items)) {
      return res.status(400).json({
        status: 'error',
        message: '订单数据格式错误：缺少items字段'
      })
    }

    if (typeof order.totalPrice !== 'number') {
      return res.status(400).json({
        status: 'error',
        message: '订单数据格式错误：totalPrice必须是数字'
      })
    }

    // 添加订单ID和接收时间
    const orderWithId = {
      ...order,
      id: orderHistory.length + 1,
      receivedAt: Date.now()
    }

    // 保存到历史记录
    orderHistory.push(orderWithId)

    // 推送订单到所有连接的服务端应用
    const orderJson = JSON.stringify(orderWithId)
    let sentCount = 0

    wsClients.forEach(client => {
      if (client.readyState === 1) { // WebSocket.OPEN
        client.send(orderJson)
        sentCount++
      }
    })

    console.log(`订单已推送到 ${sentCount} 个客户端`)

    // 返回成功响应
    res.json({
      status: 'success',
      message: '订单接收成功',
      orderId: orderWithId.id,
      pushedTo: sentCount
    })

  } catch (error) {
    console.error('处理订单失败:', error)
    res.status(500).json({
      status: 'error',
      message: '服务器内部错误'
    })
  }
})

/**
 * 获取订单历史
 * GET /orders
 */
app.get('/orders', (req, res) => {
  res.json({
    status: 'success',
    total: orderHistory.length,
    orders: orderHistory
  })
})

/**
 * 清空订单历史
 * DELETE /orders
 */
app.delete('/orders', (req, res) => {
  const count = orderHistory.length
  orderHistory.length = 0

  res.json({
    status: 'success',
    message: `已清空 ${count} 个订单`
  })
})

// 启动HTTP服务器
// Railway 会通过环境变量 PORT 指定端口，本地开发使用 8080
const PORT = process.env.PORT || 8080
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log('='.repeat(50))
  console.log('📡 订单服务器启动成功！')
  console.log('='.repeat(50))
  console.log(`HTTP 服务器: http://localhost:${PORT}`)
  console.log(`WebSocket 服务器: ws://localhost:${PORT}`)
  console.log(`环境: ${process.env.NODE_ENV || 'development'}`)
  console.log('='.repeat(50))
  console.log('等待客户端连接...')
  console.log('')
})

// 创建WebSocket服务器
const wss = new WebSocketServer({ server })

/**
 * WebSocket连接处理
 *
 * 当OrderServer应用连接时触发
 */
wss.on('connection', (ws, req) => {
  const clientIp = req.socket.remoteAddress
  console.log(`✅ 新的WebSocket连接: ${clientIp}`)

  // 添加到客户端集合
  wsClients.add(ws)
  console.log(`当前连接数: ${wsClients.size}`)

  // 发送欢迎消息
  ws.send(JSON.stringify({
    type: 'welcome',
    message: '连接成功',
    totalOrders: orderHistory.length
  }))

  // 监听客户端消息
  ws.on('message', (message) => {
    console.log('收到WebSocket消息:', message.toString())
  })

  // 监听连接关闭
  ws.on('close', () => {
    console.log(`❌ WebSocket连接关闭: ${clientIp}`)
    wsClients.delete(ws)
    console.log(`当前连接数: ${wsClients.size}`)
  })

  // 监听错误
  ws.on('error', (error) => {
    console.error('WebSocket错误:', error)
    wsClients.delete(ws)
  })
})

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n正在关闭服务器...')

  // 关闭所有WebSocket连接
  wsClients.forEach(client => {
    client.close()
  })

  // 关闭HTTP服务器
  server.close(() => {
    console.log('服务器已关闭')
    process.exit(0)
  })
})
