'use strict';

const db = uniCloud.database();
const usersCollection = db.collection('uni-id-users');
const userSettingsCollection = db.collection('user_settings');
const userStocksCollection = db.collection('user_stocks');
const tradeRecordsCollection = db.collection('trade_records');

exports.main = async (event, context) => {
  const { userId, token, stockCode, stockName, type, price, quantity, amount } = event;
  
  if (!userId || !token || !stockCode || !stockName || !type || !price || !quantity) {
    return {
      code: 1,
      msg: '参数不完整'
    };
  }
  
  try {
    // 验证token
    const userRecord = await usersCollection.doc(userId).get();
    
    if (!userRecord.data || userRecord.data.length === 0) {
      return {
        code: 2,
        msg: '用户不存在'
      };
    }
    
    const user = userRecord.data[0];
    if (user.token !== token) {
      return {
        code: 3,
        msg: 'token无效'
      };
    }
    
    // 获取用户设置（资产信息）
    const userSettings = await userSettingsCollection.where({
      user_id: userId
    }).get();
    
    if (!userSettings.data || userSettings.data.length === 0) {
      return {
        code: 4,
        msg: '用户资产信息不存在'
      };
    }
    
    const settings = userSettings.data[0];
    const availableFunds = parseFloat(settings.available_funds || '0.00');
    
    // 计算交易金额
    const tradeAmount = price * quantity;
    
    // 买入逻辑
    if (type === 'buy') {
      // 检查资金是否足够
      if (availableFunds < tradeAmount) {
        return {
          code: 5,
          msg: '可用资金不足'
        };
      }
      
      // 更新用户资金
      const newAvailableFunds = (availableFunds - tradeAmount).toFixed(2);
      
      // 检查是否已有该股票持仓
      const existingStock = await userStocksCollection.where({
        user_id: userId,
        stock_code: stockCode,
        is_favorite: false
      }).get();
      
      if (existingStock.data && existingStock.data.length > 0) {
        // 更新现有持仓
        const stock = existingStock.data[0];
        const totalVolume = stock.volume + quantity;
        const totalCost = stock.volume * stock.cost_price + tradeAmount;
        const newCostPrice = (totalCost / totalVolume).toFixed(2);
        
        await userStocksCollection.doc(stock._id).update({
          volume: totalVolume,
          cost_price: parseFloat(newCostPrice),
          current_price: price,
          update_time: Date.now()
        });
      } else {
        // 创建新持仓
        await userStocksCollection.add({
          user_id: userId,
          stock_code: stockCode,
          stock_name: stockName,
          volume: quantity,
          cost_price: price,
          current_price: price,
          is_favorite: false,
          create_time: Date.now(),
          update_time: Date.now()
        });
      }
      
      // 更新用户资金
      await userSettingsCollection.doc(settings._id).update({
        available_funds: newAvailableFunds,
        update_time: Date.now()
      });
      
      // 创建交易记录
      await tradeRecordsCollection.add({
        user_id: userId,
        stock_code: stockCode,
        stock_name: stockName,
        type: 'buy',
        price: price,
        quantity: quantity,
        amount: tradeAmount.toFixed(2),
        status: 'completed',
        create_time: Date.now()
      });
      
      // 调用get-user-assets云函数重新计算总资产和持仓市值
      await uniCloud.callFunction({
        name: 'get-user-assets',
        data: { userId, token }
      });
      
      return {
        code: 0,
        msg: '买入成功',
        data: {
          available_funds: newAvailableFunds
        }
      };
    } 
    // 卖出逻辑
    else if (type === 'sell') {
      // 检查持仓是否足够
      const existingStock = await userStocksCollection.where({
        user_id: userId,
        stock_code: stockCode,
        is_favorite: false
      }).get();
      
      if (!existingStock.data || existingStock.data.length === 0 || existingStock.data[0].volume < quantity) {
        return {
          code: 6,
          msg: '持仓不足'
        };
      }
      
      const stock = existingStock.data[0];
      const remainingVolume = stock.volume - quantity;
      
      // 更新用户资金
      const newAvailableFunds = (availableFunds + tradeAmount).toFixed(2);
      
      if (remainingVolume > 0) {
        // 更新持仓
        await userStocksCollection.doc(stock._id).update({
          volume: remainingVolume,
          current_price: price,
          update_time: Date.now()
        });
      } else {
        // 删除持仓
        await userStocksCollection.doc(stock._id).remove();
      }
      
      // 更新用户资金
      await userSettingsCollection.doc(settings._id).update({
        available_funds: newAvailableFunds,
        update_time: Date.now()
      });
      
      // 创建交易记录
      await tradeRecordsCollection.add({
        user_id: userId,
        stock_code: stockCode,
        stock_name: stockName,
        type: 'sell',
        price: price,
        quantity: quantity,
        amount: tradeAmount.toFixed(2),
        status: 'completed',
        create_time: Date.now()
      });
      
      // 调用get-user-assets云函数重新计算总资产和持仓市值
      await uniCloud.callFunction({
        name: 'get-user-assets',
        data: { userId, token }
      });
      
      return {
        code: 0,
        msg: '卖出成功',
        data: {
          available_funds: newAvailableFunds
        }
      };
    } else {
      return {
        code: 7,
        msg: '不支持的交易类型'
      };
    }
  } catch (error) {
    console.error('交易执行失败:', error);
    return {
      code: 500,
      msg: '交易执行失败',
      error: error.message
    };
  }
};

/**
 * 更新用户资产信息
 * @param {String} userId 用户ID
 */
async function updateUserAssets(userId) {
  try {
    // 获取用户设置
    const userSettings = await userSettingsCollection.where({
      user_id: userId
    }).get();
    
    if (!userSettings.data || userSettings.data.length === 0) {
      return;
    }
    
    const settings = userSettings.data[0];
    const availableFunds = parseFloat(settings.available_funds || '0.00');
    
    // 获取用户所有持仓
    const userStocks = await userStocksCollection.where({
      user_id: userId,
      is_favorite: false,
      volume: db.command.gt(0)
    }).get();
    
    // 计算持仓市值和总成本
    let positionValue = 0;
    let totalCost = 0;
    
    if (userStocks.data && userStocks.data.length > 0) {
      userStocks.data.forEach(stock => {
        if (stock.volume && stock.current_price) {
          positionValue += stock.volume * stock.current_price;
          totalCost += stock.volume * stock.cost_price;
        }
      });
    }
    
    // 计算总利润率
    let totalProfit = '0.00';
    if (totalCost > 0) {
      totalProfit = ((positionValue - totalCost) / totalCost * 100).toFixed(2);
    }
    
    // 更新总资产
    const totalAssets = (availableFunds + positionValue).toFixed(2);
    
    // 更新用户设置
    await userSettingsCollection.doc(settings._id).update({
      total_assets: totalAssets,
      position_value: positionValue.toFixed(2),
      total_profit: totalProfit,
      update_time: Date.now()
    });
    
    console.log(`用户 ${userId} 资产已更新:`, {
      availableFunds,
      positionValue: positionValue.toFixed(2),
      totalAssets,
      totalProfit
    });
    
    // 更新每个持仓的盈亏比例
    if (userStocks.data && userStocks.data.length > 0) {
      for (const stock of userStocks.data) {
        if (stock.volume > 0 && stock.cost_price > 0) {
          const profit = ((stock.current_price - stock.cost_price) / stock.cost_price * 100).toFixed(2);
          await userStocksCollection.doc(stock._id).update({
            profit: profit
          });
        }
      }
    }
  } catch (error) {
    console.error('更新用户资产失败:', error);
  }
} 