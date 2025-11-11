'use strict';

const db = uniCloud.database();
const usersCollection = db.collection('uni-id-users');
const userSettingsCollection = db.collection('user_settings');
const userStocksCollection = db.collection('user_stocks');

exports.main = async (event, context) => {
  const { userId, token } = event;
  
  if (!userId || !token) {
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
    
    // 获取用户设置
    const userSettings = await userSettingsCollection.where({
      user_id: userId
    }).get();
    
    let availableFunds = '0.00';
    let totalAssets = '0.00';
    let totalProfit = '0.00'; // 修改默认值为0.00
    let isVip = false;
    let positionValue = '0.00';
    
    // 如果有用户设置，使用设置中的资产信息
    if (userSettings.data && userSettings.data.length > 0) {
      const settings = userSettings.data[0];
      availableFunds = settings.available_funds || availableFunds;
      isVip = settings.is_vip || isVip;
      
      // 保留数据库中的totalProfit值，不覆盖
      totalProfit = settings.total_profit || totalProfit;
    } else {
      // 如果没有用户设置，创建默认设置
      await userSettingsCollection.add({
        user_id: userId,
        available_funds: availableFunds,
        total_assets: totalAssets,
        total_profit: totalProfit, // 使用0.00作为默认值
        is_vip: isVip,
        position_value: positionValue,
        create_time: Date.now(),
        update_time: Date.now()
      });
    }
    
    // 获取用户持仓总市值
    const userStocks = await userStocksCollection.where({
      user_id: userId,
      is_favorite: false, // 只计算持仓，不计算自选
      volume: db.command.gt(0) // 持仓数量大于0
    }).get();
    
    // 计算持仓市值
    let calculatedPositionValue = 0;
    let totalCost = 0;
    
    // 如果有持仓数据，计算持仓市值和总成本
    if (userStocks.data && userStocks.data.length > 0) {
      userStocks.data.forEach(stock => {
        if (stock.volume && stock.current_price) {
          const stockValue = stock.volume * stock.current_price;
          calculatedPositionValue += stockValue;
          totalCost += stock.volume * stock.cost_price;
        }
      });
      
      positionValue = calculatedPositionValue.toFixed(2);
      
      // 不再计算totalProfit，保留数据库中的值
      // const totalProfitAmount = calculatedPositionValue - totalCost;
      // if (totalCost > 0) {
      //   totalProfit = (totalProfitAmount / totalCost * 100).toFixed(2);
      // }
    } else {
      positionValue = '0.00';
      // 不重置totalProfit，保留原值
      // totalProfit = '0.00';
    }
    
    // 更新总资产 = 持仓市值 + 可用资金
    const parsedAvailableFunds = parseFloat(availableFunds);
    totalAssets = (calculatedPositionValue + parsedAvailableFunds).toFixed(2);
    
    // 更新用户设置，但不更新totalProfit
    if (userSettings.data && userSettings.data.length > 0) {
      await userSettingsCollection.doc(userSettings.data[0]._id).update({
        position_value: positionValue,
        total_assets: totalAssets,
        // 移除total_profit字段，不更新它
        update_time: Date.now()
      });
    }
    
    console.log(`用户 ${userId} 资产信息:`, {
      availableFunds,
      positionValue,
      totalAssets,
      totalProfit
    });
    
    return {
      code: 0,
      msg: '获取成功',
      data: {
        availableFunds,
        totalAssets,
        totalProfit,
        isVip,
        positionValue
      }
    };
  } catch (error) {
    console.error('获取用户资产信息失败:', error);
    return {
      code: 500,
      msg: '获取用户资产信息失败',
      error: error.message
    };
  }
}; 