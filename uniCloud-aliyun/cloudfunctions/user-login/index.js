'use strict';
const crypto = require('crypto');

const db = uniCloud.database();
const userCollection = db.collection('uni-id-users');

// 生成随机token
function generateToken(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < length; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

exports.main = async (event, context) => {
  const { action, username, password } = event;
  
  // 根据action执行不同操作
  switch (action) {
    case 'login':
      return await login(username, password);
    case 'register':
      return await register(username, password);
    case 'logout':
      return await logout(event.token, event.user_id);
    default:
      return {
        code: 400,
        message: '未知操作'
      };
  }
};

// 用户登录
async function login(username, password) {
  if (!username || !password) {
    return {
      code: 400,
      message: '用户名和密码不能为空'
    };
  }
  
  try {
  // 查询用户
    const { data } = await userCollection.where({
      username: username,
      password: password // 实际应用中应该使用加密密码
  }).get();
  
    if (data.length === 0) {
      return {
        code: 401,
        message: '用户名或密码错误'
      };
  }
  
    const user = data[0];
  
  // 生成token
    const token = generateToken();
    const tokenExpired = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7天后过期
  
  // 更新用户token
  await userCollection.doc(user._id).update({
      token: token,
      token_expired: tokenExpired,
      last_login_time: Date.now()
  });
  
  return { 
    code: 200, 
      message: '登录成功',
      data: {
        userId: user._id,
        username: user.username,
        token: token,
        tokenExpired: tokenExpired
      }
    };
  } catch (e) {
    console.error('登录失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
}

// 用户注册
async function register(username, password) {
  if (!username || !password) {
    return {
      code: 400,
      message: '用户名和密码不能为空'
    };
  }
  
  try {
    // 检查用户名是否已存在
    const { data } = await userCollection.where({
      username: username
    }).get();
    
    if (data.length > 0) {
      return {
        code: 400,
        message: '用户名已存在'
      };
    }
    
    // 生成token
    const token = generateToken();
    const tokenExpired = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7天后过期
    
    // 创建新用户
    const result = await userCollection.add({
      username: username,
      password: password, // 实际应用中应该使用加密密码
      token: token,
      token_expired: tokenExpired,
      register_time: Date.now(),
      last_login_time: Date.now()
    });
    
    return {
      code: 200,
      message: '注册成功',
    data: { 
        userId: result.id,
        username: username,
        token: token,
        tokenExpired: tokenExpired
      }
    };
  } catch (e) {
    console.error('注册失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
}

// 用户登出
async function logout(token, userId) {
  if (!token || !userId) {
    return {
      code: 400,
      message: '参数不完整'
    };
  }
  
  try {
    // 清除用户token
    await userCollection.doc(userId).update({
      token: '',
      token_expired: 0
    });
    
    return {
      code: 200,
      message: '登出成功'
  };
  } catch (e) {
    console.error('登出失败:', e);
    return {
      code: 500,
      message: '服务器错误'
    };
  }
}