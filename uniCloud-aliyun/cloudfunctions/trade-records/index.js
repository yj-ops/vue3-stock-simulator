'use strict';

/**
 * 交易记录操作云函数
 * 支持添加、获取交易记录
 */
const db = uniCloud.database();
const tradeRecordsCollection = db.collection('trade_records');
const userCollection = db.collection('uni-id-users');

// 验证token
async function validateToken(token, userId) {
  try {
    // 从用户集合中查询用户信息
    const { data } = await userCollection.where({
      _id: userId,
      token: token
    }).get();
    
    // 如果找到用户且token未过期，则验证通过
    if (data && data.length > 0) {
      const user = data[0];
      // 检查token是否过期（如果有设置过期时间）
      if (user.token_expired && user.token_expired < Date.now()) {
        return false;
      }
      return true;
    }
    
    return false;
  } catch (e) {
    console.error('验证token失败:', e);
    return false;
  }
}

exports.main = async (event, context) => {
  const { action, token, user_id, trade_record } = event;
  
  // 验证token
  if (token && user_id) {
    const isValid = await validateToken(token, user_id);
    if (!isValid) {
      return {
        code: 401,
        message: '登录已过期，请重新登录'
      };
    }
  } else {
    return {
      code: 401,
      message: '未登录'
    };
  }
  
  // 根据action执行不同操作
  switch (action) {
    case 'add':
      // 添加交易记录
      return await addTradeRecord(user_id, trade_record);
    case 'list':
      // 获取交易记录列表
      return await getTradeRecords(user_id);
    case 'positions':
      // 获取持仓数据
      return await getPositions(user_id);
    default:
      return {
        code: 400,
        message: '未知操作'
      };
  }
};

/**
 * 添加交易记录
 */
async function addTradeRecord(userId, record) {
  if (!record || !record.stock_code || !record.stock_name || !record.price || !record.quantity) {
    return {
      code: 400,
      message: '交易信息不完整'
    };
  }
  
  try {
    // 添加用户ID和创建时间
    const tradeRecord = {
      ...record,
      user_id: userId,
      create_time: Date.now()
    };
    
    // 插入数据库
    const result = await tradeRecordsCollection.add(tradeRecord);
    
    return {
      code: 200,
      message: '交易记录添加成功',
      data: {
        id: result.id
      }
    };
  } catch (e) {
    console.error('添加交易记录失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
}

/**
 * 获取交易记录列表
 */
async function getTradeRecords(userId) {
  try {
    // 查询该用户的所有交易记录，按时间倒序排列
    const { data } = await tradeRecordsCollection
      .where({
        user_id: userId
      })
      .orderBy('create_time', 'desc')
      .get();
    
    // 格式化数据
    const records = data.map(item => ({
      id: item._id,
      name: item.stock_name,
      code: item.stock_code,
      type: item.trade_type,
      price: item.price.toFixed(2),
      volume: item.quantity,
      amount: item.amount.toFixed(2),
      time: new Date(item.create_time).toLocaleString(),
      status: item.status
    }));
    
    return {
      code: 200,
      message: '获取交易记录成功',
      data: records
    };
  } catch (e) {
    console.error('获取交易记录失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
}

/**
 * 获取持仓数据
 */
async function getPositions(userId) {
  try {
    // 查询该用户的所有交易记录
    const { data } = await tradeRecordsCollection
      .where({
        user_id: userId
      })
      .get();
    
    // 计算持仓
    const positionsMap = {};
    
    data.forEach(item => {
      const { stock_code, stock_name, trade_type, price, quantity } = item;
      
      if (!positionsMap[stock_code]) {
        positionsMap[stock_code] = {
          code: stock_code,
          name: stock_name,
          volume: 0,
          cost: 0,
          currentPrice: price, // 使用最近一次交易价格作为当前价格
          profit: 0
        };
      }
      
      // 买入增加持仓，卖出减少持仓
      if (trade_type === '买入') {
        positionsMap[stock_code].volume += quantity;
        positionsMap[stock_code].cost += price * quantity;
      } else if (trade_type === '卖出') {
        positionsMap[stock_code].volume -= quantity;
      }
    });
    
    // 过滤掉持仓量为0的股票，并计算盈亏
    const positions = Object.values(positionsMap)
      .filter(item => item.volume > 0)
      .map(item => {
        const avgCost = item.cost / item.volume;
        const profit = ((item.currentPrice - avgCost) / avgCost * 100).toFixed(2);
        
        return {
          ...item,
          avgCost: avgCost.toFixed(2),
          profit: profit
        };
      });
    
    return {
      code: 200,
      message: '获取持仓数据成功',
      data: positions
    };
  } catch (e) {
    console.error('获取持仓数据失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
} 