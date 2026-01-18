# OrderServer Backend

订单服务器后端 - 使用 Node.js + Express + WebSocket

## 功能

- 接收客户端的 HTTP POST 请求（订单）
- 通过 WebSocket 推送订单到服务端应用
- 存储订单历史记录
- 提供订单查询接口

## 安装依赖

```bash
cd OrderServer-Backend
npm install
```

## 启动服务器

```bash
npm start
```

或者使用开发模式（自动重启）：

```bash
npm run dev
```

## API 接口

### 1. 健康检查

```
GET http://localhost:8080/
```

### 2. 提交订单

```
POST http://localhost:8080/order
Content-Type: application/json

{
  "items": ["珍珠奶茶", "芝士奶盖"],
  "totalPrice": 33.0,
  "timestamp": 1705564800000
}
```

### 3. 获取订单历史

```
GET http://localhost:8080/orders
```

### 4. 清空订单

```
DELETE http://localhost:8080/orders
```

## WebSocket 连接

```javascript
const ws = new WebSocket('ws://localhost:8080')

ws.onmessage = (event) => {
  const order = JSON.parse(event.data)
  console.log('收到订单:', order)
}
```

## 注意事项

- 服务器默认监听 8080 端口
- 支持跨域请求（CORS）
- WebSocket 自动推送订单到所有连接的客户端
