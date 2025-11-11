'use strict';

/**
 * 用户设置操作云函数
 * 支持获取和更新用户设置
 */
const db = uniCloud.database();
const userSettingsCollection = db.collection('user_settings');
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
  const { action, userId, token, data } = event;
  
  if (!action || !userId || !token) {
    return {
      code: 1,
      msg: '参数不完整'
    };
  }
  
  try {
    // 验证token
    const userRecord = await userCollection.doc(userId).get();
    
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
    
    // 根据操作类型执行不同的操作
    if (action === 'get') {
      // 获取用户设置
      const settingsRecord = await userSettingsCollection.where({
        user_id: userId
      }).get();
      
      if (!settingsRecord.data || settingsRecord.data.length === 0) {
        // 创建默认设置
        const defaultSettings = {
          user_id: userId,
          available_funds: '10000.00',
          total_assets: '10000.00',
          total_profit: '0.00',
          is_vip: false,
          theme: 'system',
          auto_refresh: true,
          refresh_interval: 5,
          notification_settings: {
            price_alert: true,
            news_alert: true
          },
          create_time: Date.now(),
          update_time: Date.now()
        };
        
        const result = await userSettingsCollection.add(defaultSettings);
        defaultSettings._id = result.id;
        
        return {
          code: 0,
          msg: '获取成功',
          data: defaultSettings
        };
      }
      
      return {
        code: 0,
        msg: '获取成功',
        data: settingsRecord.data[0]
      };
    } else if (action === 'update') {
      // 更新用户设置
      if (!data) {
        return {
          code: 4,
          msg: '更新数据不能为空'
        };
      }
      
      // 获取当前设置
      const settingsRecord = await userSettingsCollection.where({
        user_id: userId
      }).get();
      
      if (!settingsRecord.data || settingsRecord.data.length === 0) {
        // 创建新设置
        const newSettings = {
          user_id: userId,
          ...data,
          create_time: Date.now(),
          update_time: Date.now()
        };
        
        const result = await userSettingsCollection.add(newSettings);
        
        return {
          code: 0,
          msg: '创建成功',
          data: {
            _id: result.id
          }
        };
      } else {
        // 更新现有设置
        const settingId = settingsRecord.data[0]._id;
        
        await userSettingsCollection.doc(settingId).update({
          ...data,
          update_time: Date.now()
        });
        
        return {
          code: 0,
          msg: '更新成功'
        };
      }
    } else if (action === 'recharge') {
      // 充值操作
      if (!data || !data.amount) {
        return {
          code: 4,
          msg: '充值金额不能为空'
        };
      }
      
      const amount = parseFloat(data.amount);
      if (isNaN(amount) || amount <= 0) {
        return {
          code: 5,
          msg: '充值金额必须大于0'
        };
      }
      
      // 获取当前设置
      const settingsRecord = await userSettingsCollection.where({
        user_id: userId
      }).get();
      
      if (!settingsRecord.data || settingsRecord.data.length === 0) {
        // 创建新设置
        const newSettings = {
          user_id: userId,
          available_funds: amount.toFixed(2),
          total_assets: amount.toFixed(2),
          total_profit: '0.00',
          is_vip: false,
          theme: 'system',
          auto_refresh: true,
          refresh_interval: 5,
          notification_settings: {
            price_alert: true,
            news_alert: true
          },
          create_time: Date.now(),
          update_time: Date.now()
        };
        
        const result = await userSettingsCollection.add(newSettings);
        
        return {
          code: 0,
          msg: '充值成功',
          data: {
            available_funds: amount.toFixed(2),
            total_assets: amount.toFixed(2)
          }
        };
      } else {
        // 更新现有设置
        const setting = settingsRecord.data[0];
        const settingId = setting._id;
        
        const currentFunds = parseFloat(setting.available_funds || '0.00');
        const currentAssets = parseFloat(setting.total_assets || '0.00');
        
        const newFunds = (currentFunds + amount).toFixed(2);
        const newAssets = (currentAssets + amount).toFixed(2);
        
        await userSettingsCollection.doc(settingId).update({
          available_funds: newFunds,
          total_assets: newAssets,
          update_time: Date.now()
        });
        
        return {
          code: 0,
          msg: '充值成功',
          data: {
            available_funds: newFunds,
            total_assets: newAssets
          }
        };
      }
    } else {
      return {
        code: 6,
        msg: '不支持的操作类型'
      };
    }
  } catch (error) {
    console.error('用户设置操作失败:', error);
    return {
      code: 500,
      msg: '操作失败',
      error: error.message
    };
  }
};

/**
 * 获取用户设置
 */
async function getUserSettings(userId) {
  try {
    // 查询用户设置
    const { data } = await userSettingsCollection.where({
      user_id: userId
    }).get();
    
    if (data.length > 0) {
      return {
        code: 200,
        message: '获取用户设置成功',
        data: data[0]
      };
    } else {
      // 如果没有设置，创建默认设置
      const defaultSettings = {
        user_id: userId,
        theme: 'light',
        notification: true,
        auto_refresh: true,
        refresh_interval: 5000,
        create_time: Date.now()
      };
      
      const result = await userSettingsCollection.add(defaultSettings);
      
      return {
        code: 200,
        message: '创建默认设置成功',
        data: {
          _id: result.id,
          ...defaultSettings
        }
      };
    }
  } catch (e) {
    console.error('获取用户设置失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
}

/**
 * 更新用户设置
 */
async function updateUserSettings(userId, settings) {
  if (!settings) {
    return {
      code: 400,
      message: '设置数据不能为空'
    };
  }
  
  try {
    // 查询用户设置
    const { data } = await userSettingsCollection.where({
      user_id: userId
    }).get();
    
    if (data.length > 0) {
      // 更新现有设置
      await userSettingsCollection.doc(data[0]._id).update({
        ...settings,
        update_time: Date.now()
      });
      
      return {
        code: 200,
        message: '更新设置成功'
      };
    } else {
      // 创建新设置
      const newSettings = {
        user_id: userId,
        ...settings,
        create_time: Date.now()
      };
      
      await userSettingsCollection.add(newSettings);
      
      return {
        code: 200,
        message: '创建设置成功'
      };
    }
  } catch (e) {
    console.error('更新用户设置失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
} 