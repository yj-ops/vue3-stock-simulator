// 网络请求封装

// 请求拦截器
const requestInterceptor = (config) => {
  // 获取token
  const token = uni.getStorageSync('token');
  if (token) {
    config.header = {
      ...config.header,
      'Authorization': `Bearer ${token}`
    };
  }
  return config;
};

// 响应拦截器
const responseInterceptor = (response) => {
  if (response.statusCode === 401) {
    // token过期，清除用户信息并跳转到登录页
    uni.removeStorageSync('token');
    uni.removeStorageSync('userInfo');
    uni.navigateTo({
      url: '/pages/user/login'
    });
    return Promise.reject(new Error('未授权'));
  }
  return response;
};

// 请求函数
const request = (options) => {
  options = requestInterceptor(options);
  return new Promise((resolve, reject) => {
    uni.request({
      ...options,
      success: (res) => {
        const response = responseInterceptor(res);
        resolve(response);
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
};

export default request; 