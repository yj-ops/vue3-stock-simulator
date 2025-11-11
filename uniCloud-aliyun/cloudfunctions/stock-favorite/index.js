'use strict';

/**
 * 自选股操作云函数
 * 支持添加、删除、获取自选股列表等操作
 */
const db = uniCloud.database();
const usersCollection = db.collection('uni-id-users');
const favoritesCollection = db.collection('user_stocks');

exports.main = async (event, context) => {
  const { action, token, user_id, stock_code, stock_name } = event;
  
  if (!action || !token || !user_id) {
    return {
      code: 400,
      msg: '参数不完整'
    };
  }
  
  try {
    // 验证token
    const userRecord = await usersCollection.doc(user_id).get();
    
    if (!userRecord.data || userRecord.data.length === 0) {
      return {
        code: 401,
        msg: '用户不存在'
      };
    }
    
    const user = userRecord.data[0];
    if (user.token !== token) {
      return {
        code: 402,
        msg: 'token无效'
      };
    }
    
    // 根据操作类型执行不同的操作
    if (action === 'add') {
      // 添加自选股
      if (!stock_code || !stock_name) {
        return {
          code: 403,
          msg: '股票信息不完整'
        };
      }
      
      // 检查是否已存在
      const existingRecord = await favoritesCollection.where({
        user_id,
        stock_code
      }).get();
      
      if (existingRecord.data && existingRecord.data.length > 0) {
        return {
          code: 200,
          msg: '该股票已在自选列表中'
        };
      }
      
      // 添加新记录
      await favoritesCollection.add({
        user_id,
        stock_code,
        stock_name,
        create_time: Date.now()
      });
      
      return {
        code: 200,
        msg: '添加成功'
      };
    } else if (action === 'remove') {
      // 删除自选股
      if (!stock_code) {
        return {
          code: 403,
          msg: '股票代码不能为空'
        };
      }
      
      // 查找并删除记录
      const existingRecord = await favoritesCollection.where({
        user_id,
        stock_code
      }).get();
      
      if (!existingRecord.data || existingRecord.data.length === 0) {
        return {
          code: 404,
          msg: '该股票不在自选列表中'
        };
      }
      
      await favoritesCollection.doc(existingRecord.data[0]._id).remove();
      
      return {
        code: 200,
        msg: '删除成功'
      };
    } else if (action === 'list') {
      // 获取自选股列表
      const favoritesList = await favoritesCollection.where({
        user_id
      }).get();
      
      return {
        code: 200,
        msg: '获取成功',
        data: favoritesList.data || []
      };
    } else {
      return {
        code: 405,
        msg: '不支持的操作类型'
      };
    }
  } catch (error) {
    console.error('自选股操作失败:', error);
    return {
      code: 500,
      msg: '操作失败',
      error: error.message
    };
  }
}; 