/**
 * 股票行情API模块
 * 主要处理股票数据的获取和处理
 */

// 腾讯股票行情接口基础URL
const TENCENT_API_BASE = 'http://qt.gtimg.cn/q='
// API基础URL
const API_BASE = 'https://fc-mp-67d58cd9-f394-4c2b-b875-5e1d0ea24d6a.next.bspapp.com'
// WebSocket服务地址
const WS_API_BASE = 'wss://your-websocket-api.com/quotes'

let ws = null
let subscribers = new Map()

/**
 * 初始化WebSocket连接
 * @param {Function} onMessage - 消息处理回调
 * @returns {WebSocket} - WebSocket实例
 */
export const initWebSocket = (onMessage) => {
  if (ws && ws.readyState === WebSocket.OPEN) return ws

  ws = new WebSocket(WS_API_BASE)
  
  ws.onopen = () => {
    console.log('WebSocket connected')
  }
  
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data)
    // 通知所有订阅者
    subscribers.forEach((callback, code) => {
      if (data.code === code) {
        callback(data)
      }
    })
    // 调用全局消息处理回调
    if (onMessage) onMessage(data)
  }
  
  ws.onerror = (error) => {
    console.error('WebSocket error:', error)
  }
  
  ws.onclose = () => {
    console.log('WebSocket closed')
    // 自动重连
    setTimeout(() => initWebSocket(onMessage), 3000)
  }
  
  return ws
}

/**
 * 订阅股票实时数据
 * @param {string} code - 股票代码
 * @param {Function} callback - 数据更新回调
 */
export const subscribeStock = (code, callback) => {
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    initWebSocket()
  }
  subscribers.set(code, callback)
  ws.send(JSON.stringify({ type: 'subscribe', code }))
}

/**
 * 取消订阅股票实时数据
 * @param {string} code - 股票代码
 */
export const unsubscribeStock = (code) => {
  subscribers.delete(code)
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'unsubscribe', code }))
  }
}

/**
 * 获取腾讯股票实时行情数据
 * @param {string|string[]} codes - 股票代码或股票代码数组
 * @returns {Promise<string>} - 返回行情数据字符串
 * 
 * 数据格式说明：
 * 返回的数据以~分隔，主要字段含义：
 * arr[1]: 股票名称
 * arr[2]: 股票代码
 * arr[3]: 当前价格
 * arr[4]: 昨收价
 * arr[5]: 今开价
 * arr[32]: 涨跌幅
 * arr[34]: 成交量
 * arr[37]: 成交额
 */
export const getTencentQuotes = async (codes) => {
  try {
    // 处理单个代码和代码数组的情况
    const codeStr = Array.isArray(codes) ? codes.join(',') : codes
    const response = await uni.request({
      url: TENCENT_API_BASE + codeStr,
      method: 'GET'
    })
    const data = response.data
    return data
  } catch (error) {
    console.error('获取股票数据失败:', error)
    throw error
  }
}

/**
 * 解析腾讯股票行情数据
 * @param {String} data 腾讯股票行情数据
 * @returns {Object} 解析后的股票数据
 */
export function parseTencentQuote(data) {
  try {
    if (!data) return null;
    
    const stockDataList = data.split('\n').filter(Boolean);
    if (stockDataList.length === 0) return null;
    
    const stockData = stockDataList[0];
    const parts = stockData.split('"');
    if (parts.length < 2) return null;
    
    const values = parts[1].split('~');
    if (values.length < 33) return null;
    
    return {
      name: values[1],
      code: values[2],
      price: Number(values[3]),
      change: Number(values[32]),
      changeValue: Number(values[31]),
      open: Number(values[5]),
      high: Number(values[33]),
      low: Number(values[34]),
      volume: Number(values[6]),
      amount: Number(values[37]),
      date: values[30],
      time: values[29]
    };
  } catch (error) {
    console.error('解析股票数据失败:', error);
    return null;
  }
}

/**
 * 搜索股票
 * @param {String} keyword 搜索关键词
 * @returns {Promise<Array>} 搜索结果
 */
export async function searchStock(keyword) {
  try {
    if (!keyword) return [];
    
    // 处理股票代码格式
    let code = keyword.trim();
    let results = [];
    
    // 如果是6位数字，尝试上海和深圳市场
    if (/^\d{6}$/.test(code)) {
      const shResult = await getTencentQuotes('sh' + code);
      const szResult = await getTencentQuotes('sz' + code);
      
      if (shResult) {
        const shData = parseTencentQuote(shResult);
        if (shData) results.push(shData);
      }
      
      if (szResult) {
        const szData = parseTencentQuote(szResult);
        if (szData) results.push(szData);
      }
    } 
    // 如果已经包含市场前缀
    else if (/^(sh|sz|hk)\d+$/.test(code)) {
      const result = await getTencentQuotes(code);
      if (result) {
        const data = parseTencentQuote(result);
        if (data) results.push(data);
      }
    }
    // 尝试模糊搜索
    else {
      // 这里可以添加更多的股票代码映射或调用其他API进行模糊搜索
      // 作为示例，这里只返回几个热门股票
      const defaultCodes = ['sh000001', 'sz399001', 'sh600519', 'sz300750'];
      const promises = defaultCodes.map(code => getTencentQuotes(code));
      const responses = await Promise.all(promises);
      
      responses.forEach(response => {
        if (response) {
          const data = parseTencentQuote(response);
          if (data && (data.name.includes(keyword) || data.code.includes(keyword))) {
            results.push(data);
          }
        }
      });
    }
    
    return results;
  } catch (error) {
    console.error('搜索股票失败:', error);
    return [];
  }
}

/**
 * 获取用户持仓数据
 * @param {String} userId 用户ID
 * @returns {Promise<Array>} 持仓数据
 */
export async function getUserHoldings(userId) {
  try {
    // 调用云函数获取用户持仓
    const res = await uniCloud.callFunction({
      name: 'get-user-holdings',
      data: { userId }
    });
    
    if (res.result && res.result.code === 0) {
      return res.result.data || [];
    } else {
      console.error('获取持仓数据失败:', res.result);
      return [];
    }
  } catch (error) {
    console.error('获取持仓数据失败:', error);
    return [];
  }
}

/**
 * 执行交易
 * @param {Object} params 交易参数
 * @returns {Promise<Object>} 交易结果
 */
export async function executeTrade(params) {
  try {
    // 调用云函数执行交易
    const res = await uniCloud.callFunction({
      name: 'execute-trade',
      data: params
    });
    
    return res.result;
  } catch (error) {
    console.error('执行交易失败:', error);
    throw error;
  }
}

// 网易财经API获取实时行情（部分支持，备用）
export const getNeteaseQuotes = (codes) => {
  // codes: ['0600519','000001']，网易API股票代码格式不同，需适配
  const url = `https://api.money.126.net/data/feed/${codes.join(",")},money.api`;
  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: 'GET',
      dataType: 'jsonp',
      success: (res) => {
        resolve(res.data);
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}; 