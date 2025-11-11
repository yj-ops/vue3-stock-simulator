'use strict';

const db = uniCloud.database();
const usersCollection = db.collection('uni-id-users');
const userStocksCollection = db.collection('user_stocks');

exports.main = async (event, context) => {
  const { userId } = event;
  
  if (!userId) {
    return {
      code: 1,
      msg: '用户ID不能为空'
    };
  }
  
  try {
    // 验证用户是否存在
    const userRecord = await usersCollection.doc(userId).get();
    
    if (!userRecord.data || userRecord.data.length === 0) {
      return {
        code: 2,
        msg: '用户不存在'
      };
    }
    
    // 查询用户持仓数据
    const userStocks = await userStocksCollection.where({
      user_id: userId,
      is_favorite: false, // 只查询持仓，不查询自选
      volume: db.command.gt(0) // 持仓数量大于0
    }).get();
    
    // 格式化返回数据
    const holdings = userStocks.data.map(stock => {
      return {
        name: stock.stock_name,
        code: stock.stock_code,
        price: stock.current_price || 0,
        costPrice: stock.cost_price || 0,
        volume: stock.volume || 0,
        profit: stock.profit || 0,
        marketValue: (stock.current_price * stock.volume) || 0
      };
    });
    
    console.log(`用户 ${userId} 的持仓数据:`, holdings);
    
    return {
      code: 0,
      msg: '获取成功',
      data: holdings
    };
  } catch (error) {
    console.error('获取用户持仓数据失败:', error);
    return {
      code: 500,
      msg: '获取用户持仓数据失败',
      error: error.message
    };
  }
}; 